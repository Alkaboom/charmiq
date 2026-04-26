import type { PlanTier } from '@/constants/plans';

/** Fallbacks for dev preview & character slots. Prompt caps are in `lib/usage.ts` (per product). */
export const LIMITS: Record<
  PlanTier,
  { maxCharacters: number; responsesPerDay: number }
> = {
  free: { maxCharacters: 3, responsesPerDay: 0 },
  /** Starter / Starter Pack week — aligned with product caps in lib/usage (rolling 7d for prompts) */
  starter: { maxCharacters: 3, responsesPerDay: 60 },
  pro: { maxCharacters: 12, responsesPerDay: 300 },
  elite: { maxCharacters: Number.POSITIVE_INFINITY, responsesPerDay: Number.POSITIVE_INFINITY },
};
