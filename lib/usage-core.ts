import type { PlanTier } from '@/constants/plans';

/** Client-safe usage shape returned by GET /api/usage (and server checks). */
export type UsageCheckResult = {
  plan: PlanTier;
  usedToday: number;
  /** null when plan has unlimited daily responses */
  dailyLimit: number | null;
  unlimited: boolean;
  allowed: boolean;
  shouldShowPaywall: boolean;
  /** True when subscriptions.status is active/trialing (or admin). */
  hasActiveSubscription?: boolean;
  /** True when email matches ADMIN_EMAIL — Elite + unlimited everywhere */
  isAdmin?: boolean;
  /** Number of character profiles the user currently has */
  characterCount?: number;
  /** null when plan has unlimited training slots */
  characterLimit?: number | null;
  /** Prompts/credits left on the current plan window (null = unlimited). */
  creditsRemaining?: number | null;
};

/** True when the user has no credits left (free tier always out). Admins never out. */
export function isOutOfCredits(usage: UsageCheckResult | null | undefined): boolean {
  if (!usage || usage.isAdmin) return false;
  if (usage.unlimited) return false;
  return !usage.allowed;
}

export function creditsRemainingFromUsage(usage: UsageCheckResult): number | null {
  if (usage.unlimited) return null;
  return Math.max((usage.dailyLimit ?? 0) - usage.usedToday, 0);
}
