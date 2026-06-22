'use client';

type Props = {
  labels: string[];
  values: number[];
  color?: string;
};

export function AdminHourChart({ labels, values, color = '#7C3AED' }: Props) {
  const max = Math.max(...values, 1);

  return (
    <div className="flex items-end gap-0.5 sm:gap-1" style={{ height: 140 }}>
      {values.map((v, i) => (
        <div key={labels[i] ?? i} className="flex min-w-0 flex-1 flex-col items-center gap-1">
          <div
            className="w-full rounded-t-sm transition-all"
            style={{
              height: `${Math.max(v > 0 ? 6 : 2, Math.round((v / max) * 120))}px`,
              backgroundColor: color,
              opacity: v > 0 ? 1 : 0.15,
            }}
            title={`${labels[i]}:00 — ${v}`}
          />
          <span className="font-sans text-[8px] tabular-nums text-subtext sm:text-[9px]">
            {i % 3 === 0 ? labels[i] : ''}
          </span>
        </div>
      ))}
    </div>
  );
}
