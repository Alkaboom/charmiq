'use client';

type Row = { label: string; count: number };

type Props = {
  rows: Row[];
  color?: string;
  emptyLabel?: string;
};

export function AdminBarChart({ rows, color = '#7C3AED', emptyLabel = 'No data yet.' }: Props) {
  if (rows.length === 0) {
    return <p className="font-sans text-xs text-subtext">{emptyLabel}</p>;
  }

  const max = Math.max(...rows.map((r) => r.count), 1);

  return (
    <ul className="space-y-2.5">
      {rows.map((row) => (
        <li key={row.label}>
          <div className="flex items-center justify-between gap-2 font-sans text-xs">
            <span className="min-w-0 truncate text-foreground">{row.label}</span>
            <span className="shrink-0 tabular-nums text-subtext">{row.count}</span>
          </div>
          <div className="mt-1 h-2 overflow-hidden rounded-full bg-white/5">
            <div
              className="h-full rounded-full transition-all"
              style={{
                width: `${Math.max(4, Math.round((row.count / max) * 100))}%`,
                backgroundColor: color,
              }}
            />
          </div>
        </li>
      ))}
    </ul>
  );
}
