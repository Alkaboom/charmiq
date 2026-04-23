import { NextResponse } from 'next/server';
import Stripe from 'stripe';

import { createClient } from '@/lib/supabase/server';
import { type CheckoutPlanId, STRIPE_PRICE } from '@/lib/stripe';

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

  console.log('Checkout route hit, plan:', plan);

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

  // Validate all required env vars up front
  const priceStarter = STRIPE_PRICE.starter;
  const pricePro     = STRIPE_PRICE.pro;
  const priceElite   = STRIPE_PRICE.elite;
  const priceTrialOnetime = process.env.STRIPE_PRICE_TRIAL_ONETIME;

  if (planId === 'trial' && !priceStarter) {
    return NextResponse.json({ error: 'STRIPE_PRICE_STARTER is not configured.' }, { status: 500 });
  }
  if (planId === 'trial' && !priceTrialOnetime) {
    return NextResponse.json({ error: 'STRIPE_PRICE_TRIAL_ONETIME is not configured.' }, { status: 500 });
  }
  if (planId === 'starter' && !priceStarter) {
    return NextResponse.json({ error: 'STRIPE_PRICE_STARTER is not configured.' }, { status: 500 });
  }
  if (planId === 'pro' && !pricePro) {
    return NextResponse.json({ error: 'STRIPE_PRICE_PRO is not configured.' }, { status: 500 });
  }
  if (planId === 'elite' && !priceElite) {
    return NextResponse.json({ error: 'STRIPE_PRICE_ELITE is not configured.' }, { status: 500 });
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

  const base       = appUrl(request);
  const successUrl = `${base}/dashboard?upgraded=true`;
  const cancelUrl  = `${base}/upgrade`;
  const userEmail  = user.email;
  const userId     = user.id;

  // ── TRIAL ────────────────────────────────────────────────────────────────
  if (planId === 'trial') {
    console.log('Checkout plan: trial', { userId, userEmail });
    try {
      const session = await stripe.checkout.sessions.create({
        mode: 'subscription',
        currency: 'usd',
        payment_method_types: ['card'],
        line_items: [
          {
            price: priceStarter!,
            quantity: 1,
          },
          {
            price: priceTrialOnetime!,
            quantity: 1,
          },
        ],
        subscription_data: {
          trial_period_days: 3,
          trial_settings: {
            end_behavior: {
              missing_payment_method: 'cancel',
            },
          },
          metadata: {
            userId,
            plan: 'starter',
          },
        },
        payment_method_collection: 'always',
        customer_email: userEmail,
        success_url: successUrl,
        cancel_url: cancelUrl,
        metadata: {
          userId,
          plan: 'trial',
        },
      });
      if (!session.url) {
        return NextResponse.json({ error: 'No checkout URL returned.' }, { status: 500 });
      }
      return NextResponse.json({ url: session.url });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Checkout failed';
      console.error('Stripe checkout error (trial):', message, err);
      return NextResponse.json({ error: message }, { status: 500 });
    }
  }

  // ── STARTER ──────────────────────────────────────────────────────────────
  if (planId === 'starter') {
    console.log('Checkout plan: starter', { userId, userEmail });
    try {
      const session = await stripe.checkout.sessions.create({
        mode: 'subscription',
        currency: 'usd',
        payment_method_types: ['card'],
        allow_promotion_codes: true,
        line_items: [{ price: priceStarter!, quantity: 1 }],
        customer_email: userEmail,
        client_reference_id: userId,
        subscription_data: {
          metadata: { user_id: userId, plan: 'starter' },
        },
        success_url: successUrl,
        cancel_url: cancelUrl,
        metadata: { user_id: userId, plan: 'starter' },
      });
      if (!session.url) {
        return NextResponse.json({ error: 'No checkout URL returned.' }, { status: 500 });
      }
      return NextResponse.json({ url: session.url });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Checkout failed';
      console.error('Stripe checkout error (starter):', message, err);
      return NextResponse.json({ error: message }, { status: 500 });
    }
  }

  // ── PRO ──────────────────────────────────────────────────────────────────
  if (planId === 'pro') {
    console.log('Checkout plan: pro', { userId, userEmail });
    try {
      const session = await stripe.checkout.sessions.create({
        mode: 'subscription',
        currency: 'usd',
        payment_method_types: ['card'],
        allow_promotion_codes: true,
        line_items: [{ price: pricePro!, quantity: 1 }],
        customer_email: userEmail,
        client_reference_id: userId,
        subscription_data: {
          metadata: { user_id: userId, plan: 'pro' },
        },
        success_url: successUrl,
        cancel_url: cancelUrl,
        metadata: { user_id: userId, plan: 'pro' },
      });
      if (!session.url) {
        return NextResponse.json({ error: 'No checkout URL returned.' }, { status: 500 });
      }
      return NextResponse.json({ url: session.url });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Checkout failed';
      console.error('Stripe checkout error (pro):', message, err);
      return NextResponse.json({ error: message }, { status: 500 });
    }
  }

  // ── ELITE ─────────────────────────────────────────────────────────────────
  if (planId === 'elite') {
    console.log('Checkout plan: elite', { userId, userEmail });
    try {
      const session = await stripe.checkout.sessions.create({
        mode: 'subscription',
        currency: 'usd',
        payment_method_types: ['card'],
        allow_promotion_codes: true,
        line_items: [{ price: priceElite!, quantity: 1 }],
        customer_email: userEmail,
        client_reference_id: userId,
        subscription_data: {
          metadata: { user_id: userId, plan: 'elite' },
        },
        success_url: successUrl,
        cancel_url: cancelUrl,
        metadata: { user_id: userId, plan: 'elite' },
      });
      if (!session.url) {
        return NextResponse.json({ error: 'No checkout URL returned.' }, { status: 500 });
      }
      return NextResponse.json({ url: session.url });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Checkout failed';
      console.error('Stripe checkout error (elite):', message, err);
      return NextResponse.json({ error: message }, { status: 500 });
    }
  }

  return NextResponse.json({ error: 'Plan not available.' }, { status: 400 });
}
