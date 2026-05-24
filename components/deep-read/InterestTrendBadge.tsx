'use client';

import { latestTrend } from '@/lib/deep-read-interest';
import type { InterestHistoryEntry } from '@/types/deep-read';

type Props = {
  history: InterestHistoryEntry[];
  className?: string;
};

export function InterestTrendBadge({ history, className = '' }: Props) {
  if (history.length < 2) return null;
  const trend = latestTrend(history);
  const prev = history[history.length - 2]!.score;
  const last = history[history.length - 1]!.score;
  const delta = last - prev;

  if (trend === 'flat') {
    return <span className={`text-xs text-white/40 ${className}`}>→</span>;
  }

  const up = trend === 'up';
  return (
    <span className={`text-xs font-bold ${up ? 'text-green-400' : 'text-red-400'} ${className}`}>
      {up ? '↑' : '↓'}
      {Math.abs(delta)}%
    </span>
  );
}
