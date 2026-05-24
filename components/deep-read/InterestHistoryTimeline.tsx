'use client';

import { DEEP_READ_LABEL } from '@/lib/deep-read-ui';
import { interestTrend, trendSummary } from '@/lib/deep-read-interest';
import type { InterestHistoryEntry } from '@/types/deep-read';

type Props = {
  history: InterestHistoryEntry[];
};

export function InterestHistoryTimeline({ history }: Props) {
  if (history.length === 0) {
    return <p className="text-sm text-white/50">No history yet</p>;
  }

  const summary = trendSummary(history);

  return (
    <div>
      <div className="mb-3 flex items-center justify-between">
        <p className={DEEP_READ_LABEL}>Interest journey</p>
        <span className="text-xs font-semibold text-violet">{summary}</span>
      </div>
      <div className="space-y-0">
        {history.map((entry, i) => {
          const prev = i > 0 ? history[i - 1]!.score : entry.score;
          const trend = i > 0 ? interestTrend(prev, entry.score) : 'flat';
          const lineColor =
            trend === 'up' ? '#10B981' : trend === 'down' ? '#EF4444' : 'rgba(255,255,255,0.15)';
          const arrow = trend === 'up' ? '↑' : trend === 'down' ? '↓' : '→';
          const arrowClass =
            trend === 'up' ? 'text-green-400' : trend === 'down' ? 'text-red-400' : 'text-white/40';
          const dateLabel = entry.date.slice(0, 10);

          return (
            <div key={`${entry.date}-${i}`} className="relative flex gap-3 pb-4">
              {i < history.length - 1 ? (
                <div
                  className="absolute left-[11px] top-6 h-[calc(100%-8px)] w-0.5"
                  style={{ backgroundColor: lineColor }}
                />
              ) : null}
              <div
                className="relative z-10 mt-1 h-[22px] w-[22px] shrink-0 rounded-full border-2 border-[#141414]"
                style={{
                  backgroundColor:
                    entry.score <= 30
                      ? '#EF4444'
                      : entry.score <= 55
                        ? '#F59E0B'
                        : entry.score <= 80
                          ? '#10B981'
                          : '#7C3AED',
                }}
              />
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-bold text-white">{entry.score}%</span>
                  {i > 0 ? <span className={`text-xs font-bold ${arrowClass}`}>{arrow}</span> : null}
                  <span className="text-xs text-white/40">{dateLabel}</span>
                  {entry.screenshot_count != null ? (
                    <span className="text-xs text-white/30">{entry.screenshot_count} shots</span>
                  ) : null}
                </div>
                {entry.summary ? (
                  <p className="mt-1 text-xs font-medium leading-relaxed text-white/60">{entry.summary}</p>
                ) : null}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
