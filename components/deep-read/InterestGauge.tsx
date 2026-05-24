'use client';

import { useEffect, useState } from 'react';

import { INTEREST_COLOR_HEX } from '@/lib/deep-read-tier';

type Props = {
  score: number;
  color: string;
  summary?: string;
};

export function InterestGauge({ score, color, summary }: Props) {
  const [display, setDisplay] = useState(0);
  const stroke = INTEREST_COLOR_HEX[color] ?? color ?? INTEREST_COLOR_HEX.violet;
  const r = 80;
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
    <div className="flex flex-col items-center py-4">
      <div className="relative h-52 w-52">
        <svg className="h-full w-full -rotate-90" viewBox="0 0 200 200">
          <circle cx="100" cy="100" r={r} fill="none" stroke="rgba(255,255,255,0.1)" strokeWidth="12" />
          <circle
            cx="100"
            cy="100"
            r={r}
            fill="none"
            stroke={stroke}
            strokeWidth="12"
            strokeLinecap="round"
            strokeDasharray={c}
            strokeDashoffset={c * (1 - pct)}
            style={{ transition: 'stroke-dashoffset 1.2s ease-out' }}
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-4xl font-extrabold tracking-tighter text-white">{display}%</span>
        </div>
      </div>
      {summary ? (
        <p className="mt-3 max-w-sm text-center text-sm font-medium leading-relaxed text-white/90">{summary}</p>
      ) : null}
    </div>
  );
}
