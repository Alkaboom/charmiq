'use client';

import { useEffect, useState } from 'react';

type Props = {
  type: string;
  anxietyScore: number;
  avoidanceScore: number;
};

const CELLS = [
  { label: 'Anxious', active: 'Anxious' },
  { label: 'Fearful', active: 'Fearful' },
  { label: 'Secure', active: 'Secure' },
  { label: 'Avoidant', active: 'Avoidant' },
];

export function AttachmentGrid({ type, anxietyScore, avoidanceScore }: Props) {
  const [pos, setPos] = useState({ x: 50, y: 50 });

  useEffect(() => {
    const t = setTimeout(() => {
      setPos({
        x: (avoidanceScore / 100) * 100,
        y: ((100 - anxietyScore) / 100) * 100,
      });
    }, 80);
    return () => clearTimeout(t);
  }, [anxietyScore, avoidanceScore]);

  return (
    <div className="relative mx-auto max-w-xs">
      <div className="grid grid-cols-2 gap-2">
        {CELLS.map((cell) => (
          <div
            key={cell.label}
            className={`rounded-xl border p-3 text-center text-xs font-semibold transition-colors ${
              type === cell.active
                ? 'border-[color:var(--theme-accent)]/40 bg-[color:var(--theme-accent)]/12 text-[color:var(--theme-accent)]'
                : 'border-[color:var(--surface-border)] bg-[color:var(--input-bg)] text-subtext'
            }`}
          >
            {cell.label}
          </div>
        ))}
      </div>
      <div
        className="pointer-events-none absolute inset-0 transition-all duration-1000 ease-out"
        style={{ left: `${pos.x}%`, top: `${pos.y}%`, transform: 'translate(-50%, -50%)' }}
      >
        <div className="h-3 w-3 rounded-full bg-violet shadow-lg shadow-violet/50" />
      </div>
    </div>
  );
}
