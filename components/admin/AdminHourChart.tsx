'use client';

import { ADMIN_UI } from '@/lib/admin-analytics-ui';

type Props = {
  labels: string[];
  values: number[];
};

export function AdminHourChart({ labels, values }: Props) {
  const max = Math.max(...values, 1);

  return (
    <div className="flex items-end gap-0.5 sm:gap-1" style={{ height: 140 }}>
      {values.map((v, i) => (
        <div key={labels[i] ?? i} className="flex min-w-0 flex-1 flex-col items-center gap-1">
          <div
            className="w-full rounded-t-sm transition-all"
            style={{
              height: `${Math.max(v > 0 ? 6 : 2, Math.round((v / max) * 120))}px`,
              backgroundColor: v > 0 ? ADMIN_UI.accent : ADMIN_UI.accentFaint,
              opacity: v > 0 ? 1 : 0.5,
            }}
            title={`${labels[i]}:00 — ${v}`}
          />
          <span className="text-[8px] tabular-nums sm:text-[9px]" style={{ color: ADMIN_UI.label }}>
            {i % 3 === 0 ? labels[i] : ''}
          </span>
        </div>
      ))}
    </div>
  );
}
