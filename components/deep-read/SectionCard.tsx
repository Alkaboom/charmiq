'use client';

import Link from 'next/link';
import type { ReactNode } from 'react';

import {
  DEEP_READ_BODY,
  DEEP_READ_CARD_STYLE,
  DEEP_READ_SECTION_TITLE,
} from '@/lib/deep-read-ui';

type Props = {
  title: string;
  icon?: string;
  children: ReactNode;
  locked?: boolean;
  requiredPlan?: string;
  variant?: 'default' | 'warning' | 'prediction' | 'danger' | 'hard-truth';
  nested?: boolean;
  delayMs?: number;
};

const STRIPE: Record<NonNullable<Props['variant']>, string | undefined> = {
  default: undefined,
  warning: '#F59E0B',
  prediction: '#7C3AED',
  danger: '#EF4444',
  'hard-truth': 'rgba(255,255,255,0.4)',
};

export function SectionCard({
  title,
  icon,
  children,
  locked = false,
  requiredPlan = 'Pro',
  variant = 'default',
  nested = false,
  delayMs = 0,
}: Props) {
  const stripe = STRIPE[variant];
  const padding = nested ? 'p-4' : 'p-5';

  return (
    <section
      className={`animate-slide-up relative overflow-hidden rounded-[20px] border border-white/[0.08] bg-[#141414] ${padding}`}
      style={{
        ...DEEP_READ_CARD_STYLE,
        ...(stripe ? { borderLeft: `3px solid ${stripe}` } : {}),
        animationDelay: `${delayMs}ms`,
      }}
    >
      <h3 className={`mb-3 flex items-center gap-2 ${nested ? 'text-base' : DEEP_READ_SECTION_TITLE}`}>
        {icon ? <span>{icon}</span> : null}
        {title}
      </h3>
      <div className={`${DEEP_READ_BODY} ${locked ? 'select-none blur-sm' : ''}`}>{children}</div>
      {locked ? (
        <div className="absolute inset-0 flex items-center justify-center rounded-[20px] bg-black/40 backdrop-blur-sm">
          <div className="text-center">
            <span className="text-2xl">🔒</span>
            <p className="mt-2 text-sm font-bold text-white">Upgrade to {requiredPlan}</p>
            <Link
              href="/upgrade"
              className="mt-3 inline-block rounded-xl bg-violet px-4 py-2 text-xs font-bold text-white hover:brightness-110"
            >
              View Plans
            </Link>
          </div>
        </div>
      ) : null}
    </section>
  );
}
