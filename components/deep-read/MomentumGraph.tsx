'use client';

import { useEffect, useState } from 'react';

import { interestTrend } from '@/lib/deep-read-interest';
import { DEEP_READ_LABEL } from '@/lib/deep-read-ui';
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
    let emoji = '➡️';
    if (latest > 55) emoji = '📈';
    else if (latest < 45) emoji = '📉';

    return (
      <div className="flex flex-col items-center py-4 text-center">
        <p className={DEEP_READ_LABEL}>Interest over time</p>
        <span className="mt-3 text-4xl">{emoji}</span>
        <p className="mt-2 text-lg font-bold text-white">{direction}</p>
        <p className="mt-1 text-sm font-medium text-white/50">Current interest: {latest}%</p>
        <p className="mt-2 text-xs font-semibold tracking-wide text-white/40">
          Add more screenshots to track the trend
        </p>
      </div>
    );
  }

  const count = history.length;
  const points = history.map((h, i) => ({
    x: 20 + (i / (count - 1)) * 260,
    y: 100 - (h.score / 100) * 80,
  }));

  return (
    <div>
      <p className={`mb-3 text-center ${DEEP_READ_LABEL}`}>Interest over time</p>
      <svg viewBox="0 0 300 120" className="w-full">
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
          const trend =
            i > 0 ? interestTrend(history[i - 1]!.score, history[i]!.score) : 'flat';
          const fill =
            trend === 'up' ? '#10B981' : trend === 'down' ? '#EF4444' : '#7C3AED';
          return (
            <g key={i}>
              <circle cx={p.x} cy={p.y} r="4" fill={fill} />
              <text
                x={p.x}
                y={p.y - 10}
                textAnchor="middle"
                className="fill-white/50 text-[9px] font-semibold"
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
