/** Stripe-backed subscription: user may use the app. */
export function isActivePaidStatus(status: string | null | undefined): boolean {
  return status === 'active' || status === 'trialing';
}

/** Row shape from `subscriptions` for routing / “has any billing history” checks. */
export type SubscriptionGateRow = {
  status?: string | null;
  plan?: string | null;
  stripe_customer_id?: string | null;
  stripe_subscription_id?: string | null;
};

/**
 * True if the user should NOT be forced onto /upgrade: they have a row that
 * indicates checkout or a prior/lapsed subscription (so they can use the app freely).
 * Brand-new free rows ({ plan: 'free', no Stripe ids, no status }) → false.
 */
export function hasSubscriptionHistoryForFullAppAccess(
  row: SubscriptionGateRow | null | undefined,
): boolean {
  if (!row) return false;
  if (row.stripe_customer_id || row.stripe_subscription_id) return true;
  if (row.plan && row.plan !== 'free') return true;
  const s = row.status;
  if (s) {
    if (s === 'active' || s === 'trialing') return true;
    if (s === 'cancelled' || s === 'canceled' || s === 'past_due' || s === 'unpaid') return true;
  }
  return false;
}
