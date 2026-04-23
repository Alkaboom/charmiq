import 'server-only';

import Stripe from 'stripe';

export function getStripe(): Stripe {
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) throw new Error('STRIPE_SECRET_KEY is not set');
  return new Stripe(key, { typescript: true });
}

/** Checkout & webhook plan ids (URL + API). */
export type CheckoutPlanId = 'trial' | 'starter' | 'pro' | 'elite';

export const STRIPE_PRICE = {
  trial: process.env.STRIPE_PRICE_TRIAL,
  starter: process.env.STRIPE_PRICE_STARTER,
  pro: process.env.STRIPE_PRICE_PRO,
  elite: process.env.STRIPE_PRICE_ELITE,
} as const;

export function priceIdForPlan(plan: CheckoutPlanId): string | undefined {
  return STRIPE_PRICE[plan === 'trial' ? 'trial' : plan];
}

/**
 * Map Stripe price id (subscription item) to product slug for `product_plan` / usage.
 */
export function productPlanFromPriceId(priceId: string): 'trial' | 'starter' | 'pro' | 'elite' | null {
  if (priceId === process.env.STRIPE_PRICE_TRIAL) return 'trial';
  if (priceId === process.env.STRIPE_PRICE_STARTER) return 'starter';
  if (priceId === process.env.STRIPE_PRICE_PRO) return 'pro';
  if (priceId === process.env.STRIPE_PRICE_ELITE) return 'elite';
  return null;
}
