import 'server-only';

import type { AiFeature, AnalyticsEventName } from '@/lib/analytics-events';
import { createAdminClient } from '@/lib/supabase/admin';

export type RecordAnalyticsInput = {
  eventName: AnalyticsEventName | string;
  visitorId?: string | null;
  userId?: string | null;
  sessionId?: string | null;
  path?: string | null;
  meta?: Record<string, unknown>;
};

/** Fire-and-forget analytics insert (service role). Returns false when the row was not saved. */
export async function recordAnalyticsEvent(input: RecordAnalyticsInput): Promise<boolean> {
  try {
    const admin = createAdminClient();
    const { error } = await admin.from('analytics_events').insert({
      event_name: input.eventName,
      visitor_id: input.visitorId?.trim() || null,
      user_id: input.userId || null,
      session_id: input.sessionId?.trim() || null,
      path: input.path?.trim() || null,
      meta: input.meta ?? {},
    });
    if (error) {
      console.error('[analytics] insert failed:', error.message);
      return false;
    }
    return true;
  } catch (e) {
    console.error('[analytics] insert error:', e);
    return false;
  }
}

export async function trackAiPaywall(userId: string, feature: AiFeature): Promise<void> {
  try {
    await recordAnalyticsEvent({ eventName: 'ai_paywall', userId, meta: { feature } });
  } catch {
    /* fire-and-forget for callers using void */
  }
}

export async function trackAiSuccess(userId: string, feature: AiFeature): Promise<void> {
  try {
    await recordAnalyticsEvent({ eventName: 'ai_success', userId, meta: { feature } });
  } catch {
    /* fire-and-forget for callers using void */
  }
}
