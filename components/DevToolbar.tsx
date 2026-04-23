'use client';

import type { PlanTier } from '@/constants/plans';

import { useDevPreview } from './DevPreviewProvider';

const TIERS: { plan: PlanTier; label: string }[] = [
  { plan: 'free', label: 'Included' },
  { plan: 'starter', label: 'Starter' },
  { plan: 'pro', label: 'Pro' },
  { plan: 'elite', label: 'Elite' },
];

export function DevToolbar() {
  const { previewPlan, setPreviewPlan, isDevMode } = useDevPreview();

  if (!isDevMode) return null;

  return (
    <div className="fixed bottom-0 left-0 right-0 z-[100] flex items-center justify-center gap-2 border-t border-amber-500/20 bg-[#1a1408]/95 px-4 py-2 backdrop-blur-md">
      <span className="mr-2 text-[10px] font-semibold uppercase tracking-wider text-amber-400/60">Dev</span>
      {TIERS.map(({ plan, label }) => {
        const active = previewPlan === plan;
        return (
          <button
            key={plan}
            type="button"
            onClick={() => setPreviewPlan(active ? null : plan)}
            className={`rounded-full px-3 py-1 text-[11px] font-semibold transition ${
              active
                ? 'bg-amber-400 text-black'
                : 'border border-amber-500/20 text-amber-300/70 hover:border-amber-400/40 hover:text-amber-200'
            }`}
          >
            {label}
          </button>
        );
      })}
      {previewPlan ? (
        <button
          type="button"
          onClick={() => setPreviewPlan(null)}
          className="ml-1 rounded-full px-2.5 py-1 text-[10px] text-amber-400/50 transition hover:text-amber-300"
        >
          Reset
        </button>
      ) : null}
    </div>
  );
}

export function DevBanner() {
  const { previewPlan, isDevMode } = useDevPreview();

  if (!isDevMode || !previewPlan) return null;

  const planName =
    previewPlan === 'elite'
      ? 'Elite'
      : previewPlan === 'pro'
        ? 'Pro'
        : previewPlan === 'starter'
          ? 'Starter'
          : 'Included';

  return (
    <div className="sticky top-0 z-[90] flex items-center justify-center bg-amber-500/10 px-4 py-1.5 backdrop-blur-sm">
      <span className="text-[11px] font-semibold text-amber-400">
        Dev Preview — {planName} Plan
      </span>
    </div>
  );
}
