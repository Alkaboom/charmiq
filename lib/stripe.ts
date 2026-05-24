import 'server-only';

import Stripe from 'stripe';

import { LEGACY_STRIPE_PRICE_PLAN, LIVE_STRIPE_PRICES } from '@/constants/stripe-prices';

export function getStripe(): Stripe {
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) throw new Error('STRIPE_SECRET_KEY is not set');
  return new Stripe(key, { typescript: true });
}

/** Checkout & webhook plan ids (URL + API). */
export type CheckoutPlanId = 'trial' | 'starter' | 'pro' | 'elite';

export type StripePriceKey = 'starter' | 'pro' | 'elite' | 'trialOnetime';

const ENV_PRICE_KEYS: Record<StripePriceKey, string> = {
  starter: 'STRIPE_PRICE_STARTER',
  pro: 'STRIPE_PRICE_PRO',
  elite: 'STRIPE_PRICE_ELITE',
  trialOnetime: 'STRIPE_PRICE_TRIAL_ONETIME',
};

/** Resolve a Stripe price id: env var first, then live default; verify with Stripe API. */
export async function resolveStripePriceId(
  stripe: Stripe,
  key: StripePriceKey,
): Promise<string> {
  const envName = ENV_PRICE_KEYS[key];
  const envId = process.env[envName]?.trim();
  const fallback = LIVE_STRIPE_PRICES[key];
  const candidates = envId && envId !== fallback ? [envId, fallback] : [fallback, envId].filter(Boolean) as string[];

  for (const id of candidates) {
    try {
      const price = await stripe.prices.retrieve(id);
      if (price.active) return id;
    } catch {
      /* try next candidate */
    }
  }

  throw new Error(
    `Stripe price for ${key} is not configured. Set ${envName} or recreate the price in Stripe Dashboard.`,
  );
}

export const STRIPE_PRICE = {
  trial: process.env.STRIPE_PRICE_TRIAL ?? LIVE_STRIPE_PRICES.starter,
  starter: process.env.STRIPE_PRICE_STARTER ?? LIVE_STRIPE_PRICES.starter,
  pro: process.env.STRIPE_PRICE_PRO ?? LIVE_STRIPE_PRICES.pro,
  elite: process.env.STRIPE_PRICE_ELITE ?? LIVE_STRIPE_PRICES.elite,
} as const;

export function priceIdForPlan(plan: CheckoutPlanId): string | undefined {
  return STRIPE_PRICE[plan === 'trial' ? 'trial' : plan];
}

/**
 * Map Stripe price id (subscription item) to product slug for `product_plan` / usage.
 */
export function productPlanFromPriceId(priceId: string): 'trial' | 'starter' | 'pro' | 'elite' | null {
  if (priceId === LIVE_STRIPE_PRICES.starter) return 'starter';
  if (priceId === LIVE_STRIPE_PRICES.pro) return 'pro';
  if (priceId === LIVE_STRIPE_PRICES.elite) return 'elite';
  if (priceId === LIVE_STRIPE_PRICES.trialOnetime) return 'trial';

  if (priceId === process.env.STRIPE_PRICE_TRIAL) return 'trial';
  if (priceId === process.env.STRIPE_PRICE_STARTER) return 'starter';
  if (priceId === process.env.STRIPE_PRICE_PRO) return 'pro';
  if (priceId === process.env.STRIPE_PRICE_ELITE) return 'elite';

  const legacy = LEGACY_STRIPE_PRICE_PLAN[priceId];
  if (legacy === 'trial') return 'trial';
  if (legacy) return legacy;

  return null;
}
