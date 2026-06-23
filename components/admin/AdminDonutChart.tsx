'use client';

import { ADMIN_UI } from '@/lib/admin-analytics-ui';

type Row = { label: string; count: number };

type Props = {
  rows: Row[];
  emptyLabel?: string;
};

const SEGMENT_COLORS = [
  ADMIN_UI.accent,
  ADMIN_UI.accentLight,
  '#9B94E8',
  '#B8B3F0',
];

export function AdminDonutChart({ rows, emptyLabel = 'No data yet.' }: Props) {
  if (rows.length === 0) {
    return <p className="text-xs" style={{ color: ADMIN_UI.label }}>{emptyLabel}</p>;
  }

  const total = rows.reduce((a, r) => a + r.count, 0) || 1;
  let angle = 0;
  const segments = rows.map((row, i) => {
    const pct = row.count / total;
    const start = angle;
    angle += pct * 360;
    return { ...row, pct, start, end: angle, color: SEGMENT_COLORS[i % SEGMENT_COLORS.length]! };
  });

  function arcPath(cx: number, cy: number, r: number, startAngle: number, endAngle: number): string {
    const start = (startAngle - 90) * (Math.PI / 180);
    const end = (endAngle - 90) * (Math.PI / 180);
    const x1 = cx + r * Math.cos(start);
    const y1 = cy + r * Math.sin(start);
    const x2 = cx + r * Math.cos(end);
    const y2 = cy + r * Math.sin(end);
    const large = endAngle - startAngle > 180 ? 1 : 0;
    return `M ${cx} ${cy} L ${x1} ${y1} A ${r} ${r} 0 ${large} 1 ${x2} ${y2} Z`;
  }

  return (
    <div className="flex flex-col gap-6 sm:flex-row sm:items-center">
      <svg viewBox="0 0 120 120" className="mx-auto h-36 w-36 shrink-0 sm:mx-0" aria-hidden>
        {segments.map((seg) => (
          <path
            key={seg.label}
            d={arcPath(60, 60, 48, seg.start, seg.end)}
            fill={seg.color}
          />
        ))}
        <circle cx="60" cy="60" r="28" fill={ADMIN_UI.cardBg} />
      </svg>
      <ol className="min-w-0 flex-1 space-y-2.5">
        {segments
          .sort((a, b) => b.count - a.count)
          .map((seg) => (
            <li key={seg.label} className="flex items-center justify-between gap-3 text-xs">
              <div className="flex min-w-0 items-center gap-2">
                <span
                  className="h-2.5 w-2.5 shrink-0 rounded-full"
                  style={{ backgroundColor: seg.color }}
                />
                <span className="truncate font-medium" style={{ color: ADMIN_UI.number }}>
                  {seg.label}
                </span>
              </div>
              <span className="shrink-0 tabular-nums" style={{ color: ADMIN_UI.label }}>
                {seg.count}{' '}
                <span style={{ color: ADMIN_UI.numberMuted }}>
                  ({Math.round(seg.pct * 100)}%)
                </span>
              </span>
            </li>
          ))}
      </ol>
    </div>
  );
}
