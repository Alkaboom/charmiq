'use client';

import { useEffect, useState } from 'react';

import { interestTrend } from '@/lib/deep-read-interest';
import { DEEP_READ_LABEL, DEEP_READ_SCORE } from '@/lib/deep-read-ui';
import type { InterestHistoryEntry } from '@/types/deep-read';

type Props = {
  history: InterestHistoryEntry[];
  direction: string;
};

export function MomentumGraph({ history, direction }: Props) {
  const [drawn, setDrawn] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => setDrawn(true), 80);
    return () => clearTimeout(t);
  }, []);

  if (history.length < 2) {
    const latest = history[history.length - 1]?.score ?? 50;
    const low = latest < 45;

    return (
      <div className="flex flex-col items-center py-4 text-center">
        <p className={DEEP_READ_LABEL}>Interest over time</p>
        <div
          className={`mt-4 flex h-14 w-14 items-center justify-center rounded-full border-2 ${
            low ? 'border-red-500/30 bg-red-500/5' : 'border-emerald-500/30 bg-emerald-500/5'
          }`}
        >
          <svg className="h-6 w-6 text-subtext" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            {low ? (
              <path strokeLinecap="round" strokeLinejoin="round" d="M19 14l-7 7m0 0l-7-7m7 7V3" />
            ) : (
              <path strokeLinecap="round" strokeLinejoin="round" d="M5 10l7-7m0 0l7 7m-7-7v18" />
            )}
          </svg>
        </div>
        <p className={`mt-3 text-lg ${DEEP_READ_SCORE}`}>{direction}</p>
        <p className="mt-1 text-sm text-subtext">Current interest: {latest}%</p>
        <p className="mt-2 text-xs text-subtext">Add more screenshots to track the trend</p>
      </div>
    );
  }

  const count = history.length;
  const points = history.map((h, i) => ({
    x: 20 + (i / (count - 1)) * 260,
    y: 100 - (h.score / 100) * 80,
  }));

  return (
    <div className="rounded-xl border border-[color:var(--surface-border)] bg-[color:var(--input-bg)] px-2 py-3">
      <p className={`mb-2 text-center ${DEEP_READ_LABEL}`}>Interest over time</p>
      <svg viewBox="0 0 300 120" className="w-full">
        <line x1="20" y1="100" x2="280" y2="100" stroke="var(--dr-track)" strokeWidth="1" />
        {points.slice(1).map((p, i) => {
          const prev = points[i]!;
          const trend = interestTrend(history[i]!.score, history[i + 1]!.score);
          const color = trend === 'up' ? '#10B981' : trend === 'down' ? '#EF4444' : '#7C3AED';
          return (
            <line
              key={`seg-${i}`}
              x1={prev.x}
              y1={prev.y}
              x2={p.x}
              y2={p.y}
              stroke={color}
              strokeWidth="2.5"
              strokeLinecap="round"
              opacity={drawn ? 1 : 0}
              style={{ transition: 'opacity 0.8s ease-out' }}
            />
          );
        })}
        {points.map((p, i) => {
          const trend = i > 0 ? interestTrend(history[i - 1]!.score, history[i]!.score) : 'flat';
          const fill = trend === 'up' ? '#10B981' : trend === 'down' ? '#EF4444' : '#7C3AED';
          return (
            <g key={i}>
              <circle cx={p.x} cy={p.y} r="5" fill={fill} opacity={drawn ? 1 : 0} />
              <text
                x={p.x}
                y={p.y - 12}
                textAnchor="middle"
                fill="var(--dr-muted)"
                className="text-[9px] font-semibold"
                opacity={drawn ? 1 : 0}
              >
                {history[i]?.score}%
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}
