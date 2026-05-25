export type DeepReadPlan = 'free' | 'starter' | 'pro' | 'elite';

export const DEEP_READ_ACCESS = {
  free: {
    maxSections: 13,
    canChat: true,
    unlimited: false,
  },
  starter: {
    maxSections: 13,
    canChat: true,
    unlimited: false,
  },
  pro: {
    maxSections: 13,
    canChat: true,
    unlimited: false,
  },
  elite: {
    maxSections: 13,
    canChat: true,
    unlimited: true,
  },
} as const;

export function canAccessSection(plan: DeepReadPlan, sectionNumber: number): boolean {
  return sectionNumber <= DEEP_READ_ACCESS[plan].maxSections;
}

export function canUseCharmChat(plan: DeepReadPlan): boolean {
  return DEEP_READ_ACCESS[plan].canChat;
}

export function planLabel(plan: DeepReadPlan): string {
  if (plan === 'starter') return 'Starter';
  if (plan === 'pro') return 'Pro';
  if (plan === 'elite') return 'Elite';
  return 'Free';
}

/** Map app subscription plan string to Deep Read tier. */
export function toDeepReadPlan(plan: string | null | undefined, isAdmin?: boolean): DeepReadPlan {
  if (isAdmin) return 'elite';
  const p = (plan ?? 'free').toLowerCase();
  if (p === 'elite') return 'elite';
  if (p === 'pro' || p === 'weekly' || p === 'monthly') return 'pro';
  if (p === 'starter' || p === 'trial') return 'starter';
  return 'free';
}

export const INTEREST_COLOR_HEX: Record<string, string> = {
  red: '#EF4444',
  amber: '#F59E0B',
  green: '#10B981',
  violet: '#7C3AED',
};

/** Tailwind text color class for interest score chips and badges. */
export function interestScoreColorClass(score: number): string {
  if (score <= 30) return 'text-red-400';
  if (score <= 55) return 'text-amber-400';
  if (score <= 80) return 'text-green-400';
  return 'text-violet-400';
}

/** Soft pill styling for list rows and chips (readable on light + dark chrome). */
export function interestScorePillClass(score: number): string {
  if (score <= 30) return 'border-red-500/25 bg-red-500/10 text-red-700';
  if (score <= 55) return 'border-amber-500/25 bg-amber-500/10 text-amber-800';
  if (score <= 80) return 'border-emerald-500/25 bg-emerald-500/10 text-emerald-700';
  return 'border-violet-500/25 bg-violet-500/10 text-violet-700';
}
