'use client';

import { ADMIN_UI } from '@/lib/admin-analytics-ui';

type Row = { label: string; count: number };

type Props = {
  rows: Row[];
  emptyLabel?: string;
};

export function AdminBarChart({ rows, emptyLabel = 'No data yet.' }: Props) {
  if (rows.length === 0) {
    return <p className="text-xs" style={{ color: ADMIN_UI.label }}>{emptyLabel}</p>;
  }

  const max = Math.max(...rows.map((r) => r.count), 1);

  return (
    <ul className="space-y-3">
      {rows.map((row) => (
        <li key={row.label}>
          <div className="flex items-center justify-between gap-2 text-xs">
            <span className="min-w-0 truncate font-medium" style={{ color: ADMIN_UI.number }}>
              {row.label}
            </span>
            <span
              className="shrink-0 tabular-nums font-semibold"
              style={{ color: row.count === 0 ? ADMIN_UI.numberMuted : ADMIN_UI.label }}
            >
              {row.count}
            </span>
          </div>
          <div
            className="mt-1.5 h-2 overflow-hidden rounded-full"
            style={{ backgroundColor: ADMIN_UI.accentFaint }}
          >
            <div
              className="h-full rounded-full transition-all"
              style={{
                width: `${Math.max(row.count > 0 ? 4 : 0, Math.round((row.count / max) * 100))}%`,
                backgroundColor: ADMIN_UI.accent,
              }}
            />
          </div>
        </li>
      ))}
    </ul>
  );
}
