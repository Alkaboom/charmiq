import 'server-only';

import Stripe from 'stripe';

export function getStripe(): Stripe {
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) throw new Error('STRIPE_SECRET_KEY is not set');
  return new Stripe(key, { typescript: true });
}

export type PlanId = 'trial' | 'starter' | 'weekly' | 'monthly';

export const STRIPE_PRICES: Record<PlanId, string | undefined> = {
  // Trial = one-time Starter base price + STRIPE_COUPON_TRIAL coupon → $0.99 once.
  trial:   process.env.STRIPE_PRICE_STARTER,
  // Starter Pack = recurring weekly subscription ($5.99/week).
  starter: process.env.STRIPE_PRICE_STARTER_RECURRING,
  weekly:  process.env.STRIPE_PRICE_WEEKLY,
  monthly: process.env.STRIPE_PRICE_MONTHLY,
};

export function planFromPriceId(priceId: string): PlanId | null {
  if (priceId === process.env.STRIPE_PRICE_STARTER_RECURRING) return 'starter';
  if (priceId === process.env.STRIPE_PRICE_STARTER)           return 'starter';
  if (priceId === process.env.STRIPE_PRICE_WEEKLY)            return 'weekly';
  if (priceId === process.env.STRIPE_PRICE_MONTHLY)           return 'monthly';
  return null;
}

/**
 * Maps a Stripe product to the DB `subscriptions.plan` column (`free` | `pro` | `elite`).
 * `product_plan` on the same row (see migrations) stores the Stripe product id for limits
 * (trial / starter / weekly / monthly). Weekly is *pro* with a weekly prompt cap, not unlimited.
 */
export function dbTierFromPlan(plan: PlanId): 'pro' | 'elite' {
  if (plan === 'monthly') return 'elite';
  return 'pro';
}
