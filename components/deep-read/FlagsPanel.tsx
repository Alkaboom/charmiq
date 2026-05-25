'use client';

import { DEEP_READ_BODY } from '@/lib/deep-read-ui';

type Props = {
  green: string[];
  red: string[];
};

function FlagRow({ tone, text }: { tone: 'green' | 'red'; text: string }) {
  return (
    <li className="flex gap-2.5">
      <span
        className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${
          tone === 'green' ? 'bg-emerald-500' : 'bg-red-500'
        }`}
        aria-hidden
      />
      <span className={DEEP_READ_BODY}>{text}</span>
    </li>
  );
}

export function FlagsPanel({ green, red }: Props) {
  return (
    <div className="grid gap-5 sm:grid-cols-2">
      <div>
        <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-emerald-600">Green flags</p>
        <ul className="space-y-2.5">
          {green.map((f) => (
            <FlagRow key={f} tone="green" text={f} />
          ))}
        </ul>
      </div>
      <div>
        <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-red-600">Red flags</p>
        <ul className="space-y-2.5">
          {red.map((f) => (
            <FlagRow key={f} tone="red" text={f} />
          ))}
        </ul>
      </div>
    </div>
  );
}
