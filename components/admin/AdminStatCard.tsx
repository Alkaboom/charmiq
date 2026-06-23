import { ADMIN_UI } from '@/lib/admin-analytics-ui';

export function AdminStatCard({
  label,
  value,
  sub,
}: {
  label: string;
  value: string | number;
  sub?: string;
  accent?: string;
}) {
  const num = typeof value === 'number' ? value : parseFloat(String(value).replace(/[^0-9.-]/g, ''));
  const isZero = typeof value === 'number' ? value === 0 : Number.isNaN(num) ? false : num === 0;

  return (
    <div
      className="rounded-[14px] border bg-white px-4 py-4"
      style={{ borderColor: ADMIN_UI.border }}
    >
      <p className="text-xs font-medium" style={{ color: ADMIN_UI.label }}>
        {label}
      </p>
      <p
        className="mt-1 text-[28px] font-bold tabular-nums leading-none"
        style={{ color: isZero ? ADMIN_UI.numberMuted : ADMIN_UI.number }}
      >
        {value}
      </p>
      {sub ? (
        <p className="mt-1 text-[10px]" style={{ color: ADMIN_UI.numberMuted }}>
          {sub}
        </p>
      ) : null}
    </div>
  );
}
