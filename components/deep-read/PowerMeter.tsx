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

  const fill =
    score < -10 ? '#EF4444' : score > 10 ? '#7C3AED' : '#10B981';

  return (
    <div>
      <svg viewBox="0 0 300 60" className="w-full">
        <line x1="20" y1="30" x2="280" y2="30" stroke="rgba(255,255,255,0.1)" strokeWidth="4" strokeLinecap="round" />
        <line x1="150" y1="20" x2="150" y2="40" stroke="rgba(255,255,255,0.2)" strokeWidth="2" />
        <circle
          cx={dotX}
          cy="30"
          r="8"
          fill={fill}
          style={{ transition: 'cx 1s ease-out' }}
        />
        <text x="20" y="55" className="fill-white/50 text-[10px]">
          You
        </text>
        <text x="260" y="55" textAnchor="end" className="fill-white/50 text-[10px]">
          Them
        </text>
      </svg>
      {label ? <p className="mt-2 text-center text-sm font-semibold text-white">{label}</p> : null}
    </div>
  );
}
