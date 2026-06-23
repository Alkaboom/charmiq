import type { FunnelStep } from '@/lib/admin-analytics-types';
import { ADMIN_UI } from '@/lib/admin-analytics-ui';

type Props = {
  steps: FunnelStep[];
};

export function AdminFunnel({ steps }: Props) {
  const top = steps[0]?.count || 1;

  return (
    <ul className="space-y-4">
      {steps.map((step, i) => {
        const widthPct = Math.max(2, Math.round((step.count / top) * 100));
        const muted = step.count === 0;
        return (
          <li key={step.id}>
            <div className="flex items-baseline justify-between gap-4">
              <span className="text-sm font-medium" style={{ color: ADMIN_UI.number }}>
                {step.label}
              </span>
              <span
                className="text-2xl font-bold tabular-nums sm:text-[28px]"
                style={{ color: muted ? ADMIN_UI.numberMuted : ADMIN_UI.number }}
              >
                {step.count}
              </span>
            </div>
            <div
              className="mt-2 h-1.5 overflow-hidden rounded-full"
              style={{ backgroundColor: ADMIN_UI.accentFaint }}
            >
              <div
                className="h-full rounded-full transition-all"
                style={{ width: `${widthPct}%`, backgroundColor: ADMIN_UI.accent }}
              />
            </div>
            {i > 0 ? (
              <p className="mt-1 text-[11px]" style={{ color: ADMIN_UI.label }}>
                {step.pct}% of previous step
              </p>
            ) : null}
          </li>
        );
      })}
    </ul>
  );
}
