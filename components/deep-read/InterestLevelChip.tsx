'use client';

import { interestScoreColorClass } from '@/lib/deep-read-tier';
import { latestTrend, trendSummary } from '@/lib/deep-read-interest';
import type { InterestHistoryEntry } from '@/types/deep-read';

type Props = {
  score: number;
  onOpen: () => void;
  variant?: 'card' | 'bar';
  history?: InterestHistoryEntry[];
};

export function InterestLevelChip({ score, onOpen, variant = 'card', history = [] }: Props) {
  const colorClass = interestScoreColorClass(score);
  const trend = history.length >= 2 ? latestTrend(history) : null;
  const summary = history.length >= 2 ? trendSummary(history) : null;

  const trendEl =
    trend === 'up' ? (
      <span className="text-xs font-bold text-green-400">↑</span>
    ) : trend === 'down' ? (
      <span className="text-xs font-bold text-red-400">↓</span>
    ) : null;

  const inner = (
    <>
      <span className="flex items-center gap-2 text-sm font-semibold text-white/70">
        <span aria-hidden>❤️</span>
        Interest Level
        {summary ? <span className="text-[10px] font-medium text-white/35">{summary}</span> : null}
      </span>
      <span className="flex items-center gap-2">
        {trendEl}
        <span className={`text-sm font-bold ${colorClass}`}>{score}%</span>
        <span className="text-white/30">›</span>
      </span>
    </>
  );

  if (variant === 'bar') {
    return (
      <button
        type="button"
        onClick={onOpen}
        className="flex w-full items-center justify-between border-b border-white/[0.06] bg-[#141414] px-4 py-2.5 text-left transition hover:bg-[#181818]"
        style={{ padding: '10px 16px' }}
      >
        {inner}
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={onOpen}
      className="flex w-full items-center justify-between rounded-xl border border-white/[0.06] bg-[#141414] px-4 py-2.5 text-left transition hover:border-violet/30"
    >
      {inner}
    </button>
  );
}
