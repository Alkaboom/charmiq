export const ANALYTICS_VISITOR_COOKIE = 'charmiq_vid';

export function createAnalyticsVisitorId(): string {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  return `v_${Date.now()}_${Math.random().toString(36).slice(2, 11)}`;
}
