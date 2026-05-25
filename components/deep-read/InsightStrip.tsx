'use client';

import { DEEP_READ_LABEL } from '@/lib/deep-read-ui';

type Chip = {
  label: string;
  value: string;
  hint?: string;
};

type Props = {
  chips: Chip[];
};

export function InsightStrip({ chips }: Props) {
  return (
    <div className="scrollbar-none -mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
      {chips.map((c) => (
        <div
          key={c.label}
          className="min-w-[7.5rem] shrink-0 rounded-xl border border-[color:var(--surface-border)] bg-card px-3 py-2.5 shadow-sm"
        >
          <p className={DEEP_READ_LABEL}>{c.label}</p>
          <p className="font-display mt-1 text-lg font-semibold tracking-tight text-foreground">{c.value}</p>
          {c.hint ? <p className="mt-0.5 text-[10px] text-subtext">{c.hint}</p> : null}
        </div>
      ))}
    </div>
  );
}
