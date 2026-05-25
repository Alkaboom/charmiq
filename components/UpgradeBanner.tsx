'use client';

import Link from 'next/link';

import type { PlanTier } from '@/constants/plans';
import type { UsageCheckResult } from '@/lib/usage-core';

function bannerCopy(plan: PlanTier): { message: string; cta: string } | null {
  switch (plan) {
    case 'free':
      return { message: 'Upgrade to Pro for more responses each week.', cta: 'Upgrade' };
    case 'starter':
      return { message: 'Upgrade to Pro for more responses each week.', cta: 'Upgrade' };
    case 'pro':
      return { message: 'Upgrade to Elite for unlimited responses.', cta: 'Upgrade' };
    default:
      return null;
  }
}

type Props = {
  usage: UsageCheckResult | null;
  plan?: PlanTier;
  className?: string;
};

export function UpgradeBanner({ usage, plan, className = 'mt-5' }: Props) {
  const effectivePlan = plan ?? usage?.plan ?? 'free';
  if (usage?.isAdmin || usage?.unlimited || effectivePlan === 'elite') return null;

  const copy = bannerCopy(effectivePlan);
  if (!copy) return null;

  return (
    <p className={`text-sm text-subtext ${className}`}>
      {copy.message}{' '}
      <Link
        href="/upgrade"
        className="font-medium text-[color:var(--theme-accent)] underline-offset-2 transition hover:underline"
      >
        {copy.cta}
      </Link>
    </p>
  );
}
