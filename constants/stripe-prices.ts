/**
 * Live Stripe price IDs (USD) for the CharmIQ production account.
 * Env vars override these when set; checkout falls back here if env IDs are invalid.
 */
export const LIVE_STRIPE_PRICES = {
  /** $5.99/week — Starter Pack subscription */
  starter: 'price_1TPTDHFYgqorLyG9MHR8AHSo',
  /** $15.99/week — Weekly Pro */
  pro: 'price_1TPTCTFYgqorLyG9OB1Xlf9y',
  /** $29.99/month — Elite / Monthly Unlimited */
  elite: 'price_1TPTBNFYgqorLyG9xaf0SLhb',
  /** $0.99 one-time — 3-day trial fee (paired with starter subscription) */
  trialOnetime: 'price_1TPS87FYgqorLyG9oWvo1On4',
} as const;

/** Legacy price IDs — keep for webhook mapping on existing subscriptions. */
export const LEGACY_STRIPE_PRICE_PLAN: Record<string, 'starter' | 'pro' | 'elite' | 'trial'> = {
  price_1TMuynFYgqorLyG9hp3sFe1g: 'starter',
  price_1TMuzfFYgqorLyG9drepHqbe: 'pro',
  price_1TMv13FYgqorLyG98ziCMzki: 'elite',
  price_1TMuv6JwR9X0FglHLIcIQzAK: 'starter',
  price_1TMxH2JwR9X0FglHCFH0zPDq: 'pro',
  price_1TMxHRJwR9X0FglHCVh64GaU: 'elite',
  price_1TPEnNJwR9X0FglHeIjpGCeV: 'trial',
};
