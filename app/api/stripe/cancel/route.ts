import { NextResponse } from 'next/server';
import Stripe from 'stripe';

import { createClient } from '@/lib/supabase/server';

export const runtime = 'nodejs';

function getStripeOrThrow() {
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) {
    throw new Error('STRIPE_SECRET_KEY is not set');
  }
  return new Stripe(key, { typescript: true });
}

/** Current user's Stripe subscription — cancel at period end state + period end date. */
export async function GET() {
  const supabase = createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { data: row, error: rowError } = await supabase
    .from('subscriptions')
    .select('stripe_subscription_id')
    .eq('user_id', user.id)
    .maybeSingle();

  if (rowError) {
    return NextResponse.json({ error: rowError.message }, { status: 500 });
  }

  const subId = row?.stripe_subscription_id as string | null | undefined;
  if (!subId) {
    return NextResponse.json({
      hasSubscription: false,
      cancelAtPeriodEnd: false,
      currentPeriodEnd: null,
    });
  }

  try {
    const stripe = getStripeOrThrow();
    const sub = await stripe.subscriptions.retrieve(subId);
    return NextResponse.json({
      hasSubscription: true,
      cancelAtPeriodEnd: sub.cancel_at_period_end === true,
      currentPeriodEnd: sub.current_period_end
        ? new Date(sub.current_period_end * 1000).toISOString()
        : null,
    });
  } catch (e) {
    const msg = e instanceof Error ? e.message : 'Failed to read subscription';
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}

type Body = { resume?: boolean };

/**
 * Default: set cancel_at_period_end: true (keeps access until period end).
 * { resume: true }: undo scheduled cancellation.
 */
export async function POST(request: Request) {
  let body: Body = {};
  try {
    body = (await request.json()) as Body;
  } catch {
    body = {};
  }

  const supabase = createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { data: row, error: rowError } = await supabase
    .from('subscriptions')
    .select('stripe_subscription_id')
    .eq('user_id', user.id)
    .maybeSingle();

  if (rowError) {
    return NextResponse.json({ error: rowError.message }, { status: 500 });
  }

  const subId = row?.stripe_subscription_id as string | null | undefined;
  if (!subId) {
    return NextResponse.json(
      { error: 'No active Stripe subscription on file.' },
      { status: 400 },
    );
  }

  try {
    const stripe = getStripeOrThrow();
    const resume = body.resume === true;
    const updated = await stripe.subscriptions.update(subId, {
      cancel_at_period_end: !resume,
    });

    const currentPeriodEnd = updated.current_period_end
      ? new Date(updated.current_period_end * 1000).toISOString()
      : null;

    if (resume) {
      return NextResponse.json({
        success: true,
        message: 'Your subscription will continue. You are no longer scheduled to cancel.',
        currentPeriodEnd,
        cancelAtPeriodEnd: updated.cancel_at_period_end === true,
      });
    }

    return NextResponse.json({
      success: true,
      message:
        'Your subscription has been cancelled. You keep access until your billing period ends.',
      currentPeriodEnd,
      cancelAtPeriodEnd: updated.cancel_at_period_end === true,
    });
  } catch (e) {
    const msg = e instanceof Error ? e.message : 'Stripe request failed';
    console.error('[Stripe cancel]', msg, e);
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
