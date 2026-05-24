import { NextResponse } from 'next/server';
import Stripe from 'stripe';

import { createClient } from '@/lib/supabase/server';
import { type CheckoutPlanId, resolveStripePriceId } from '@/lib/stripe';

export const runtime = 'nodejs';

const VALID: CheckoutPlanId[] = ['trial', 'starter', 'pro', 'elite'];

function appUrl(request: Request): string {
  return (
    process.env.NEXT_PUBLIC_APP_URL ??
    request.headers.get('origin') ??
    process.env.NEXT_PUBLIC_SITE_URL ??
    'http://localhost:3000'
  );
}

export async function POST(request: Request) {
  type Body = { plan?: string; userId?: string; userEmail?: string };
  let plan: string | undefined;
  let body: Body;
  try {
    body = (await request.json()) as Body;
    plan = body.plan;
  } catch {
    return NextResponse.json({ error: 'Invalid request body' }, { status: 400 });
  }

  const supabase = createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();

  if (authError || !user?.id || !user.email) {
    return NextResponse.json({ error: 'You must be logged in to subscribe.' }, { status: 401 });
  }

  if (body.userId && body.userId !== user.id) {
    return NextResponse.json({ error: 'Session mismatch.' }, { status: 403 });
  }

  const planId = plan as CheckoutPlanId;
  if (!plan || !VALID.includes(planId)) {
    return NextResponse.json({ error: 'Invalid plan selected.' }, { status: 400 });
  }

  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) {
    console.error('[Stripe checkout] STRIPE_SECRET_KEY is not set');
    return NextResponse.json(
      { error: 'Payment system is not configured. STRIPE_SECRET_KEY is missing.' },
      { status: 500 },
    );
  }

  const stripe = new Stripe(key, { typescript: true });

  let priceStarter: string;
  let pricePro: string;
  let priceElite: string;
  let priceTrialOnetime: string;

  try {
    [priceStarter, pricePro, priceElite, priceTrialOnetime] = await Promise.all([
      resolveStripePriceId(stripe, 'starter'),
      resolveStripePriceId(stripe, 'pro'),
      resolveStripePriceId(stripe, 'elite'),
      resolveStripePriceId(stripe, 'trialOnetime'),
    ]);
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Stripe prices are not configured.';
    console.error('[Stripe checkout] price resolution failed:', message);
    return NextResponse.json({ error: message }, { status: 500 });
  }

  const base       = appUrl(request);
  const successUrl = `${base}/dashboard?upgraded=true`;
  const cancelUrl  = `${base}/upgrade`;
  const userEmail  = user.email;
  const userId     = user.id;

  const sessionBase = {
    currency: 'usd' as const,
    payment_method_types: ['card' as const],
    customer_email: userEmail,
    client_reference_id: userId,
    success_url: successUrl,
    cancel_url: cancelUrl,
  };

  try {
    if (planId === 'trial') {
      const session = await stripe.checkout.sessions.create({
        ...sessionBase,
        mode: 'subscription',
        line_items: [
          { price: priceStarter, quantity: 1 },
          { price: priceTrialOnetime, quantity: 1 },
        ],
        subscription_data: {
          trial_period_days: 3,
          trial_settings: {
            end_behavior: { missing_payment_method: 'cancel' },
          },
          metadata: { userId, plan: 'starter' },
        },
        payment_method_collection: 'always',
        metadata: { userId, plan: 'trial' },
      });
      if (!session.url) {
        return NextResponse.json({ error: 'No checkout URL returned.' }, { status: 500 });
      }
      return NextResponse.json({ url: session.url });
    }

    const priceByPlan = { starter: priceStarter, pro: pricePro, elite: priceElite } as const;
    const price = priceByPlan[planId];

    const session = await stripe.checkout.sessions.create({
      ...sessionBase,
      mode: 'subscription',
      allow_promotion_codes: true,
      line_items: [{ price, quantity: 1 }],
      subscription_data: {
        metadata: { user_id: userId, plan: planId },
      },
      metadata: { user_id: userId, plan: planId },
    });

    if (!session.url) {
      return NextResponse.json({ error: 'No checkout URL returned.' }, { status: 500 });
    }
    return NextResponse.json({ url: session.url });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Checkout failed';
    console.error(`Stripe checkout error (${planId}):`, message, err);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
