import type { PlanTier } from '@/constants/plans';

/** Fallbacks for dev preview & character slots. Prompt caps are in `lib/usage.ts` (per product). */
export const LIMITS: Record<
  PlanTier,
  { maxCharacters: number; responsesPerDay: number }
> = {
  free: { maxCharacters: 1, responsesPerDay: 20 },
  pro: { maxCharacters: 8, responsesPerDay: 60 },
  elite: { maxCharacters: Number.POSITIVE_INFINITY, responsesPerDay: Number.POSITIVE_INFINITY },
};
