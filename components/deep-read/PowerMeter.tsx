'use client';

import { useEffect, useState } from 'react';

type Props = {
  score: number;
  label: string;
};

export function PowerMeter({ score, label }: Props) {
  const [dotX, setDotX] = useState(150);

  useEffect(() => {
    const target = 20 + ((score + 50) / 100) * 260;
    const t = setTimeout(() => setDotX(target), 80);
    return () => clearTimeout(t);
  }, [score]);

  const fill = score < -10 ? '#EF4444' : score > 10 ? 'var(--theme-accent)' : '#10B981';

  return (
    <div className="rounded-xl border border-[color:var(--surface-border)] bg-[color:var(--input-bg)] px-2 py-3">
      <svg viewBox="0 0 300 60" className="w-full">
        <defs>
          <linearGradient id="powerGrad" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#10B981" stopOpacity="0.35" />
            <stop offset="50%" stopColor="var(--theme-accent)" stopOpacity="0.2" />
            <stop offset="100%" stopColor="#EF4444" stopOpacity="0.35" />
          </linearGradient>
        </defs>
        <line x1="20" y1="30" x2="280" y2="30" stroke="url(#powerGrad)" strokeWidth="6" strokeLinecap="round" />
        <line x1="150" y1="18" x2="150" y2="42" stroke="var(--dr-muted)" strokeWidth="1.5" strokeDasharray="3 3" />
        <circle
          cx={dotX}
          cy="30"
          r="9"
          fill={fill}
          stroke="#fff"
          strokeWidth="2"
          style={{ transition: 'cx 1s cubic-bezier(0.4, 0, 0.2, 1)' }}
        />
        <text x="20" y="54" fill="var(--dr-muted)" className="text-[10px] font-medium">
          You
        </text>
        <text x="260" y="54" textAnchor="end" fill="var(--dr-muted)" className="text-[10px] font-medium">
          Them
        </text>
      </svg>
      {label ? <p className="mt-2 text-center text-sm font-medium text-foreground">{label}</p> : null}
    </div>
  );
}
