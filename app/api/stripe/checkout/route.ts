import { NextResponse } from 'next/server';

import { createClient } from '@/lib/supabase/server';
import { getStripe, STRIPE_PRICES, type PlanId } from '@/lib/stripe';

const VALID_PLANS: PlanId[] = ['trial', 'starter', 'weekly', 'monthly'];

export async function POST(request: Request) {
  // ── Auth ──────────────────────────────────────────────────────────────
  const supabase = createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();

  if (authError || !user?.email) {
    return NextResponse.json({ error: 'You must be logged in to subscribe.' }, { status: 401 });
  }

  // ── Validate plan ─────────────────────────────────────────────────────
  const body = (await request.json()) as { plan?: string };
  const plan = body.plan as PlanId;

  if (!VALID_PLANS.includes(plan)) {
    return NextResponse.json({ error: 'Invalid plan selected.' }, { status: 400 });
  }

  const priceId = STRIPE_PRICES[plan];
  if (!priceId) {
    return NextResponse.json(
      { error: `Stripe price for plan "${plan}" is not configured.` },
      { status: 500 },
    );
  }

  // ── Build URLs ────────────────────────────────────────────────────────
  const origin =
    request.headers.get('origin') ??
    process.env.NEXT_PUBLIC_SITE_URL ??
    'http://localhost:3000';

  const successUrl = `${origin}/dashboard?payment=success`;
  const cancelUrl  = `${origin}/subscribe`;

  // ── Create Stripe checkout session ────────────────────────────────────
  const stripe = getStripe();

  try {
    if (plan === 'starter') {
      const session = await stripe.checkout.sessions.create({
        mode: 'payment',
        customer_email: user.email,
        client_reference_id: user.id,
        line_items: [{ price: priceId, quantity: 1 }],
        success_url: successUrl,
        cancel_url: cancelUrl,
        metadata: { user_id: user.id, plan: 'starter' },
      });
      return NextResponse.json({ url: session.url });
    }

    if (plan === 'trial') {
      // $0.99 charge for 3 days — trial period on the recurring price.
      // The recurring billing (weekly) kicks in after the trial ends.
      const session = await stripe.checkout.sessions.create({
        mode: 'subscription',
        customer_email: user.email,
        client_reference_id: user.id,
        line_items: [{ price: priceId, quantity: 1 }],
        subscription_data: {
          trial_period_days: 3,
          trial_settings: {
            end_behavior: { missing_payment_method: 'cancel' },
          },
          metadata: { user_id: user.id, plan: 'trial' },
        },
        // Collect payment method upfront so the trial can convert
        payment_method_collection: 'always',
        success_url: successUrl,
        cancel_url: cancelUrl,
        metadata: { user_id: user.id, plan: 'trial' },
      });
      return NextResponse.json({ url: session.url });
    }

    // Weekly or Monthly — standard subscription
    const session = await stripe.checkout.sessions.create({
      mode: 'subscription',
      customer_email: user.email,
      client_reference_id: user.id,
      line_items: [{ price: priceId, quantity: 1 }],
      subscription_data: {
        metadata: { user_id: user.id, plan },
      },
      allow_promotion_codes: true,
      success_url: successUrl,
      cancel_url: cancelUrl,
      metadata: { user_id: user.id, plan },
    });

    return NextResponse.json({ url: session.url });

  } catch (e) {
    const msg = e instanceof Error ? e.message : 'Stripe checkout failed';
    console.error('[Stripe checkout]', msg);
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
