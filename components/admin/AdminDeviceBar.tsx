'use client';

import { ADMIN_UI } from '@/lib/admin-analytics-ui';

type Row = { label: string; count: number };

type Props = {
  rows: Row[];
  emptyLabel?: string;
};

const SEGMENT_COLORS = [ADMIN_UI.accent, ADMIN_UI.accentLight, '#9B94E8', '#B8B3F0'];

export function AdminDeviceBar({ rows, emptyLabel = 'No device data yet.' }: Props) {
  if (rows.length === 0) {
    return <p className="text-xs" style={{ color: ADMIN_UI.label }}>{emptyLabel}</p>;
  }

  const total = rows.reduce((a, r) => a + r.count, 0) || 1;

  return (
    <div className="space-y-4">
      <div className="flex h-3 overflow-hidden rounded-full">
        {rows.map((row, i) => {
          const pct = (row.count / total) * 100;
          if (pct <= 0) return null;
          return (
            <div
              key={row.label}
              style={{
                width: `${pct}%`,
                backgroundColor: SEGMENT_COLORS[i % SEGMENT_COLORS.length],
              }}
              title={`${row.label}: ${Math.round(pct)}%`}
            />
          );
        })}
      </div>
      <ul className="space-y-2">
        {rows.map((row, i) => {
          const pct = Math.round((row.count / total) * 100);
          return (
            <li key={row.label} className="flex items-center justify-between text-xs">
              <div className="flex items-center gap-2">
                <span
                  className="h-2.5 w-2.5 rounded-full"
                  style={{ backgroundColor: SEGMENT_COLORS[i % SEGMENT_COLORS.length] }}
                />
                <span style={{ color: ADMIN_UI.number }}>{row.label}</span>
              </div>
              <span className="tabular-nums" style={{ color: ADMIN_UI.label }}>
                {row.count}{' '}
                <span style={{ color: ADMIN_UI.numberMuted }}>({pct}%)</span>
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
