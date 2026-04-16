import type { PlanTier } from '@/constants/plans';

export const LIMITS: Record<
  PlanTier,
  { maxCharacters: number; responsesPerDay: number }
> = {
  free: { maxCharacters: 1, responsesPerDay: 3 },
  pro: { maxCharacters: 8, responsesPerDay: 40 },
  elite: { maxCharacters: Number.POSITIVE_INFINITY, responsesPerDay: Number.POSITIVE_INFINITY },
};
