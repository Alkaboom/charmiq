/** Stripe-backed subscription: user may use the app. */
export function isActivePaidStatus(status: string | null | undefined): boolean {
  return status === 'active' || status === 'trialing';
}
