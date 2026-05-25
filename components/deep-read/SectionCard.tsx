'use client';

import Link from 'next/link';
import type { ReactNode } from 'react';

import { DeepReadIcon, type DeepReadIconName } from '@/components/deep-read/DeepReadIcons';
import { DEEP_READ_BODY, DEEP_READ_SECTION_TITLE, DR_SURFACE, DR_SURFACE_STYLE } from '@/lib/deep-read-ui';

type Props = {
  title: string;
  icon?: DeepReadIconName;
  children: ReactNode;
  locked?: boolean;
  requiredPlan?: string;
  variant?: 'default' | 'warning' | 'prediction' | 'danger' | 'hard-truth';
  nested?: boolean;
  delayMs?: number;
  hideTitle?: boolean;
};

const STRIPE: Record<NonNullable<Props['variant']>, string | undefined> = {
  default: undefined,
  warning: '#F59E0B',
  prediction: 'var(--theme-accent)',
  danger: '#EF4444',
  'hard-truth': 'var(--dr-muted)',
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
  hideTitle = false,
}: Props) {
  const stripe = STRIPE[variant];
  const padding = nested ? 'p-4' : 'p-5';

  return (
    <section
      className={`animate-slide-up relative overflow-hidden ${DR_SURFACE} ${padding}`}
      style={{
        ...DR_SURFACE_STYLE,
        ...(stripe ? { borderLeft: `3px solid ${stripe}` } : {}),
        animationDelay: `${delayMs}ms`,
      }}
    >
      {!hideTitle ? (
        <h3 className={`mb-4 flex items-center gap-2.5 ${nested ? 'text-sm' : DEEP_READ_SECTION_TITLE}`}>
          {icon ? <DeepReadIcon name={icon} size={16} /> : null}
          {title}
        </h3>
      ) : null}
      <div className={`${DEEP_READ_BODY} ${locked ? 'select-none blur-sm' : ''}`}>{children}</div>
      {locked ? (
        <div className="absolute inset-0 flex items-center justify-center rounded-2xl bg-background/60 backdrop-blur-sm">
          <div className="text-center">
            <DeepReadIcon name="lock" size={20} className="mx-auto text-subtext" />
            <p className="mt-2 text-sm font-medium text-foreground">Upgrade to {requiredPlan}</p>
            <Link
              href="/upgrade"
              className="mt-3 inline-block rounded-xl bg-[color:var(--theme-accent)] px-4 py-2 text-xs font-medium text-white hover:brightness-110"
            >
              View plans
            </Link>
          </div>
        </div>
      ) : null}
    </section>
  );
}
