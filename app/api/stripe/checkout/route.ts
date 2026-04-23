import { NextResponse } from 'next/server';
import Stripe from 'stripe';
import type { Stripe as StripeType } from 'stripe';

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

  const priceTrial = STRIPE_PRICE.trial;
  const priceStarter = STRIPE_PRICE.starter;
  const pricePro = STRIPE_PRICE.pro;
  const priceElite = STRIPE_PRICE.elite;

  if (planId === 'trial' && !priceTrial) {
    return NextResponse.json({ error: 'STRIPE_PRICE_TRIAL is not configured.' }, { status: 500 });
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

  const base = appUrl(request);
  const successUrl = `${base}/dashboard?upgraded=true`;
  const cancelUrl = `${base}/upgrade`;
  const userEmail = user.email;
  const userId = user.id;

  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) {
    console.error('[Stripe checkout] STRIPE_SECRET_KEY is not set');
    return NextResponse.json(
      { error: 'Payment system is not configured. STRIPE_SECRET_KEY is missing.' },
      { status: 500 }
    );
  }

  const stripe = new Stripe(key, { typescript: true });

  const meta = (p: string): StripeType.MetadataParam => ({
    user_id: userId,
    plan: p,
  });

  try {
    if (planId === 'trial' && priceStarter && priceTrial) {
      /* add_invoice_items is valid at session top level; Stripe Node types can lag. */
      type SessionParamsWithAddInvoice = StripeType.Checkout.SessionCreateParams & {
        add_invoice_items: { price: string; quantity: number }[];
      };
      const session = await stripe.checkout.sessions.create({
        mode: 'subscription',
        payment_method_types: ['card'],
        line_items: [{ price: priceStarter, quantity: 1 }],
        add_invoice_items: [{ price: priceTrial, quantity: 1 }],
        subscription_data: {
          trial_period_days: 3,
          trial_settings: {
            end_behavior: { missing_payment_method: 'cancel' },
          },
          metadata: {
            user_id: userId,
            plan: 'starter',
          },
        },
        payment_method_collection: 'always',
        customer_email: userEmail,
        client_reference_id: userId,
        success_url: successUrl,
        cancel_url: cancelUrl,
        metadata: meta('trial'),
      } as SessionParamsWithAddInvoice);
      if (!session.url) {
        return NextResponse.json({ error: 'No checkout URL returned.' }, { status: 500 });
      }
      return NextResponse.json({ url: session.url });
    }

    if (planId === 'starter' && priceStarter) {
      const session = await stripe.checkout.sessions.create({
        mode: 'subscription',
        payment_method_types: ['card'],
        line_items: [{ price: priceStarter, quantity: 1 }],
        customer_email: userEmail,
        client_reference_id: userId,
        subscription_data: {
          metadata: { user_id: userId, plan: 'starter' },
        },
        success_url: successUrl,
        cancel_url: cancelUrl,
        metadata: meta('starter'),
      });
      if (!session.url) {
        return NextResponse.json({ error: 'No checkout URL returned.' }, { status: 500 });
      }
      return NextResponse.json({ url: session.url });
    }

    if (planId === 'pro' && pricePro) {
      const session = await stripe.checkout.sessions.create({
        mode: 'subscription',
        payment_method_types: ['card'],
        line_items: [{ price: pricePro, quantity: 1 }],
        customer_email: userEmail,
        client_reference_id: userId,
        subscription_data: {
          metadata: { user_id: userId, plan: 'pro' },
        },
        success_url: successUrl,
        cancel_url: cancelUrl,
        metadata: meta('pro'),
      });
      if (!session.url) {
        return NextResponse.json({ error: 'No checkout URL returned.' }, { status: 500 });
      }
      return NextResponse.json({ url: session.url });
    }

    if (planId === 'elite' && priceElite) {
      const session = await stripe.checkout.sessions.create({
        mode: 'subscription',
        payment_method_types: ['card'],
        line_items: [{ price: priceElite, quantity: 1 }],
        customer_email: userEmail,
        client_reference_id: userId,
        subscription_data: {
          metadata: { user_id: userId, plan: 'elite' },
        },
        success_url: successUrl,
        cancel_url: cancelUrl,
        metadata: meta('elite'),
      });
      if (!session.url) {
        return NextResponse.json({ error: 'No checkout URL returned.' }, { status: 500 });
      }
      return NextResponse.json({ url: session.url });
    }

    return NextResponse.json({ error: 'Plan not available.' }, { status: 400 });
  } catch (e) {
    const msg = e instanceof Error ? e.message : 'Stripe checkout failed';
    console.error('[Stripe checkout]', msg, e);
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
