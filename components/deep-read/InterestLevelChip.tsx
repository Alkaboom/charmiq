'use client';

import { DeepReadIcon } from '@/components/deep-read/DeepReadIcons';
import { InterestScorePill } from '@/components/deep-read/InterestScorePill';
import { latestTrend, trendSummary } from '@/lib/deep-read-interest';

type Props = {
  score: number;
  onOpen: () => void;
  variant?: 'card' | 'bar';
  history?: import('@/types/deep-read').InterestHistoryEntry[];
};

export function InterestLevelChip({ score, onOpen, variant = 'card', history = [] }: Props) {
  const trend = history.length >= 2 ? latestTrend(history) : null;
  const summary = history.length >= 2 ? trendSummary(history) : null;

  const trendEl =
    trend === 'up' ? (
      <span className="text-xs font-semibold text-emerald-600">↑</span>
    ) : trend === 'down' ? (
      <span className="text-xs font-semibold text-red-600">↓</span>
    ) : null;

  const inner = (
    <>
      <span className="flex items-center gap-2 text-sm font-medium text-subtext">
        <DeepReadIcon name="heart" size={14} />
        <span className="text-foreground">Interest level</span>
        {summary ? <span className="hidden text-[10px] text-subtext sm:inline">{summary}</span> : null}
      </span>
      <span className="flex items-center gap-2">
        {trendEl}
        <InterestScorePill score={score} size="md" />
        <span className="text-subtext/60">›</span>
      </span>
    </>
  );

  const shell =
    'flex w-full items-center justify-between border-[color:var(--surface-border)] bg-card px-4 py-3 text-left transition hover:bg-[color:var(--input-bg)]';

  if (variant === 'bar') {
    return (
      <button type="button" onClick={onOpen} className={`${shell} border-b`}>
        {inner}
      </button>
    );
  }

  return (
    <button type="button" onClick={onOpen} className={`${shell} rounded-xl border`}>
      {inner}
    </button>
  );
}
