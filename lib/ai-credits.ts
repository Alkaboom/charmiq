import 'server-only';

import type { AiFeature } from '@/lib/analytics-events';
import { recordAnalyticsEvent } from '@/lib/analytics';
import {
  checkDailyResponseUsage,
  incrementResponseUsage,
  type UsageCheckResult,
} from '@/lib/usage';

/** Standard 402 body for AI routes when the user has no credits left. */
export function aiPaywallPayload(usage: UsageCheckResult) {
  return {
    error: 'No prompts remaining',
    code: 'PAYWALL' as const,
    usage,
  };
}

/** Call before every AI request. Returns usage when blocked. */
export async function gateAiRequest(
  userId: string,
  userEmail?: string | null,
  feature?: AiFeature,
): Promise<{ allowed: true; usage: UsageCheckResult } | { allowed: false; usage: UsageCheckResult }> {
  const usage = await checkDailyResponseUsage(userId, userEmail);
  if (!usage.allowed) {
  if (feature) {
    try {
      await recordAnalyticsEvent({
        eventName: 'ai_paywall',
        userId,
        meta: { feature },
      });
    } catch {
      /* tracking must not block AI */
    }
  }
    return { allowed: false, usage };
  }
  return { allowed: true, usage };
}

/**
 * Call once after each successful AI model call.
 * Admin accounts skip DB increment but still return fresh usage for the UI.
 */
export async function consumeAiCredit(
  userId: string,
  userEmail?: string | null,
  feature?: AiFeature,
): Promise<UsageCheckResult> {
  await incrementResponseUsage(userId, userEmail);
  if (feature) {
    try {
      await recordAnalyticsEvent({
        eventName: 'ai_success',
        userId,
        meta: { feature },
      });
    } catch {
      /* tracking must not block AI */
    }
  }
  return checkDailyResponseUsage(userId, userEmail);
}

export function creditsRemainingFromCheck(usage: UsageCheckResult): number | null {
  if (usage.unlimited) return null;
  return Math.max((usage.dailyLimit ?? 0) - usage.usedToday, 0);
}

/** Attach to successful AI JSON responses so clients can refresh the counter. */
export function usageFields(usage: UsageCheckResult) {
  return {
    usage,
    creditsRemaining: creditsRemainingFromCheck(usage),
    prompts_remaining: creditsRemainingFromCheck(usage),
  };
}
