'use client';

import { useEffect, useState } from 'react';

import { DEEP_READ_BODY, DEEP_READ_SCORE } from '@/lib/deep-read-ui';
import { INTEREST_COLOR_HEX } from '@/lib/deep-read-tier';

type Props = {
  score: number;
  color: string;
  summary?: string;
  compact?: boolean;
};

export function InterestGauge({ score, color, summary, compact = false }: Props) {
  const [display, setDisplay] = useState(0);
  const stroke = INTEREST_COLOR_HEX[color] ?? INTEREST_COLOR_HEX.violet;
  const r = compact ? 64 : 80;
  const size = compact ? 'h-40 w-40' : 'h-52 w-52';
  const c = 2 * Math.PI * r;
  const pct = display / 100;

  useEffect(() => {
    let frame = 0;
    const start = performance.now();
    const duration = 1200;
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      setDisplay(Math.round(score * t));
      if (t < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [score]);

  return (
    <div className="flex flex-col items-center py-2">
      <div className={`relative ${size}`}>
        <svg className="h-full w-full -rotate-90" viewBox="0 0 200 200">
          <circle cx="100" cy="100" r={r} fill="none" stroke="var(--dr-track)" strokeWidth={compact ? 10 : 12} />
          <circle
            cx="100"
            cy="100"
            r={r}
            fill="none"
            stroke={stroke}
            strokeWidth={compact ? 10 : 12}
            strokeLinecap="round"
            strokeDasharray={c}
            strokeDashoffset={c * (1 - pct)}
            style={{ transition: 'stroke-dashoffset 1.2s cubic-bezier(0.4, 0, 0.2, 1)' }}
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className={`${compact ? 'text-3xl' : 'text-4xl'} ${DEEP_READ_SCORE}`}>{display}%</span>
          <span className="mt-0.5 text-[10px] font-medium uppercase tracking-wider text-subtext">Interest</span>
        </div>
      </div>
      {summary ? (
        <p className={`mt-4 max-w-sm text-center ${DEEP_READ_BODY}`}>{summary}</p>
      ) : null}
    </div>
  );
}
