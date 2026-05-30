export function AdminStatCard({
  label,
  value,
  sub,
  accent,
}: {
  label: string;
  value: string | number;
  sub?: string;
  accent?: string;
}) {
  return (
    <div className="rounded-2xl border border-white/[0.06] bg-card px-4 py-3">
      <p className="font-sans text-[10px] font-medium uppercase tracking-wider text-subtext">{label}</p>
      <p className={`font-display mt-1 text-2xl font-semibold tabular-nums ${accent ?? 'text-foreground'}`}>
        {value}
      </p>
      {sub ? <p className="mt-0.5 font-sans text-[10px] text-subtext">{sub}</p> : null}
    </div>
  );
}
