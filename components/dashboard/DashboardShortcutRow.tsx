'use client';

import Link from 'next/link';
import type { ReactNode } from 'react';

const rowClass =
  'flex w-full items-center gap-3 px-4 py-3.5 text-left transition-colors hover:bg-[color:var(--input-bg)] active:opacity-90';

type Props = {
  title: string;
  subtitle?: string;
  icon: ReactNode;
  badge?: string;
  href?: string;
  onClick?: () => void;
  disabled?: boolean;
};

function RowContent({ title, subtitle, icon, badge }: Omit<Props, 'href' | 'onClick'>) {
  return (
    <>
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[color:var(--input-bg)] text-subtext">
        {icon}
      </span>
      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-2">
          <span className="text-sm font-medium text-foreground">{title}</span>
          {badge ? (
            <span className="rounded-full border border-[color:var(--surface-border)] px-1.5 py-0.5 text-[9px] font-medium uppercase tracking-wide text-subtext">
              {badge}
            </span>
          ) : null}
        </span>
        {subtitle ? <span className="mt-0.5 block text-xs text-subtext">{subtitle}</span> : null}
      </span>
      <svg className="h-4 w-4 shrink-0 text-subtext/70" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
      </svg>
    </>
  );
}

export function DashboardShortcutRow({ href, onClick, title, subtitle, icon, badge, disabled }: Props) {
  if (onClick) {
    return (
      <button type="button" onClick={onClick} disabled={disabled} className={`${rowClass} disabled:cursor-not-allowed disabled:opacity-50`}>
        <RowContent title={title} subtitle={subtitle} icon={icon} badge={badge} />
      </button>
    );
  }

  return (
    <Link href={href ?? '/dashboard'} className={rowClass}>
      <RowContent title={title} subtitle={subtitle} icon={icon} badge={badge} />
    </Link>
  );
}
