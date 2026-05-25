'use client';

import { DEEP_READ_BODY, DEEP_READ_LABEL } from '@/lib/deep-read-ui';
import { interestTrend, trendSummary } from '@/lib/deep-read-interest';
import type { InterestHistoryEntry } from '@/types/deep-read';

type Props = {
  history: InterestHistoryEntry[];
};

function scoreColor(score: number): string {
  if (score <= 30) return '#EF4444';
  if (score <= 55) return '#F59E0B';
  if (score <= 80) return '#10B981';
  return '#7C3AED';
}

export function InterestHistoryTimeline({ history }: Props) {
  if (history.length === 0) {
    return <p className="text-sm text-subtext">No history yet</p>;
  }

  const summary = trendSummary(history);

  return (
    <div>
      <div className="mb-3 flex items-center justify-between">
        <p className={DEEP_READ_LABEL}>Interest journey</p>
        <span className="text-xs font-semibold text-[color:var(--theme-accent)]">{summary}</span>
      </div>
      <div className="space-y-0">
        {history.map((entry, i) => {
          const prev = i > 0 ? history[i - 1]!.score : entry.score;
          const trend = i > 0 ? interestTrend(prev, entry.score) : 'flat';
          const lineColor = trend === 'up' ? '#10B981' : trend === 'down' ? '#EF4444' : 'var(--dr-track)';
          const arrow = trend === 'up' ? '↑' : trend === 'down' ? '↓' : '→';
          const arrowClass =
            trend === 'up' ? 'text-emerald-600' : trend === 'down' ? 'text-red-600' : 'text-subtext';

          return (
            <div key={`${entry.date}-${i}`} className="relative flex gap-3 pb-4">
              {i < history.length - 1 ? (
                <div
                  className="absolute left-[11px] top-6 h-[calc(100%-8px)] w-0.5"
                  style={{ backgroundColor: lineColor }}
                />
              ) : null}
              <div
                className="relative z-10 mt-1 h-[22px] w-[22px] shrink-0 rounded-full border-2 border-card"
                style={{ backgroundColor: scoreColor(entry.score) }}
              />
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className={`text-sm ${DEEP_READ_BODY} font-semibold`}>{entry.score}%</span>
                  {i > 0 ? <span className={`text-xs font-semibold ${arrowClass}`}>{arrow}</span> : null}
                  <span className="text-xs text-subtext">{entry.date.slice(0, 10)}</span>
                </div>
                {entry.summary ? <p className={`mt-1 text-xs ${DEEP_READ_BODY}`}>{entry.summary}</p> : null}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
