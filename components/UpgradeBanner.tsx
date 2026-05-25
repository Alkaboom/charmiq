'use client';

import Link from 'next/link';

import type { PlanTier } from '@/constants/plans';
import type { UsageCheckResult } from '@/lib/usage-core';

function bannerCopy(plan: PlanTier): { message: string; cta: string } | null {
  switch (plan) {
    case 'free':
      return { message: '✦ Upgrade to Pro — Unlock unlimited responses', cta: 'Upgrade →' };
    case 'starter':
      return { message: '✦ Upgrade for Pro — Get more responses every week', cta: 'Upgrade →' };
    case 'pro':
      return { message: '✦ Upgrade for Elite — Unlock unlimited responses', cta: 'Upgrade →' };
    default:
      return null;
  }
}

type Props = {
  usage: UsageCheckResult | null;
  plan?: PlanTier;
  className?: string;
};

export function UpgradeBanner({ usage, plan, className = 'mt-4' }: Props) {
  const effectivePlan = plan ?? usage?.plan ?? 'free';
  if (usage?.isAdmin || usage?.unlimited || effectivePlan === 'elite') return null;

  const copy = bannerCopy(effectivePlan);
  if (!copy) return null;

  return (
    <div
      className={`flex h-10 items-center justify-between rounded-xl border border-violet/25 bg-[#1a1025] px-4 ${className}`}
    >
      <p className="text-xs text-subtext">{copy.message}</p>
      <Link href="/upgrade" className="shrink-0 text-xs font-semibold text-violet transition hover:text-violet/80">
        {copy.cta}
      </Link>
    </div>
  );
}
