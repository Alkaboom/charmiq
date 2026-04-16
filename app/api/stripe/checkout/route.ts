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
  const body = (await request.json()) as { plan?: string; promoCode?: string };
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

  // ── Optional pre-applied promo code (e.g. a shareable friend link) ────
  // If provided, look up the Stripe promotion code by its customer-facing string
  // and pre-apply it so the user doesn't have to type anything at checkout.
  let promoDiscount: { promotion_code: string } | null = null;
  const rawPromo = body.promoCode?.trim();
  if (rawPromo) {
    try {
      const promos = await stripe.promotionCodes.list({
        code: rawPromo,
        active: true,
        limit: 1,
      });
      const hit = promos.data[0];
      if (hit) {
        promoDiscount = { promotion_code: hit.id };
      } else {
        console.warn(`[Stripe checkout] Promo code "${rawPromo}" not found or inactive`);
      }
    } catch (e) {
      console.warn('[Stripe checkout] Promo code lookup failed:', e);
    }
  }

  try {
    if (plan === 'starter') {
      // Starter Pack = recurring weekly $5.99 subscription. Cancel anytime via the billing portal.
      const starterCoupon = process.env.STRIPE_COUPON_STARTER;
      // Precedence: explicit promo code (friend link) > configured starter coupon > no promo field shown
      // We intentionally do NOT set `allow_promotion_codes` so random users never see a promo input.
      const starterDiscount = promoDiscount
        ? { discounts: [promoDiscount] as const }
        : starterCoupon
          ? { discounts: [{ coupon: starterCoupon }] as const }
          : {};
      const session = await stripe.checkout.sessions.create({
        mode: 'subscription',
        customer_email: user.email,
        client_reference_id: user.id,
        line_items: [{ price: priceId, quantity: 1 }],
        ...starterDiscount,
        subscription_data: {
          metadata: { user_id: user.id, plan: 'starter' },
        },
        success_url: successUrl,
        cancel_url: cancelUrl,
        metadata: { user_id: user.id, plan: 'starter' },
      });
      return NextResponse.json({ url: session.url });
    }

    if (plan === 'trial') {
      // Trial = Starter price + STRIPE_COUPON_TRIAL coupon → one-time $0.99 charge.
      // No auto-renewal; access expires after the trial window (handled in lib/usage.ts).
      const trialCoupon = process.env.STRIPE_COUPON_TRIAL;
      if (!trialCoupon) {
        return NextResponse.json(
          { error: 'Trial coupon is not configured.' },
          { status: 500 },
        );
      }
      const session = await stripe.checkout.sessions.create({
        mode: 'payment',
        customer_email: user.email,
        client_reference_id: user.id,
        line_items: [{ price: priceId, quantity: 1 }],
        discounts: [{ coupon: trialCoupon }],
        success_url: successUrl,
        cancel_url: cancelUrl,
        metadata: { user_id: user.id, plan: 'trial' },
      });
      return NextResponse.json({ url: session.url });
    }

    // Weekly or Monthly — standard subscription.
    // If a shareable promo link delivered a valid code, pre-apply it.
    // Otherwise no promo field is shown to the user — keeps codes like friend/partner codes private.
    const subscriptionDiscount = promoDiscount
      ? { discounts: [promoDiscount] as const }
      : {};
    const session = await stripe.checkout.sessions.create({
      mode: 'subscription',
      customer_email: user.email,
      client_reference_id: user.id,
      line_items: [{ price: priceId, quantity: 1 }],
      subscription_data: {
        metadata: { user_id: user.id, plan },
      },
      ...subscriptionDiscount,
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
