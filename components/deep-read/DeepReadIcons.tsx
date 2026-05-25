'use client';

import type { ReactNode, SVGProps } from 'react';

export type DeepReadIconName =
  | 'heart'
  | 'chart'
  | 'message'
  | 'brain'
  | 'flag'
  | 'masks'
  | 'eye'
  | 'star'
  | 'link'
  | 'scale'
  | 'trending'
  | 'target'
  | 'lock'
  | 'zap'
  | 'alert'
  | 'attach'
  | 'check';

type IconProps = SVGProps<SVGSVGElement> & { size?: number };

function Icon({ size = 18, className = '', children, ...rest }: IconProps & { children: ReactNode }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={`shrink-0 text-[color:var(--theme-accent)] ${className}`}
      aria-hidden
      {...rest}
    >
      {children}
    </svg>
  );
}

const paths: Record<DeepReadIconName, ReactNode> = {
  heart: (
    <>
      <path d="M20.84 4.61a5.5 5.5 0 00-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 00-7.78 7.78L12 21.23l8.84-8.84a5.5 5.5 0 000-7.78z" />
    </>
  ),
  chart: (
    <>
      <path d="M3 3v18h18" />
      <path d="M7 16l4-6 4 3 5-9" />
    </>
  ),
  message: (
    <>
      <path d="M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z" />
    </>
  ),
  brain: (
    <>
      <path d="M9.5 2A5.5 5.5 0 004 8.5c0 1.2.4 2.3 1 3.2" />
      <path d="M14.5 2A5.5 5.5 0 0120 8.5c0 1.2-.4 2.3-1 3.2" />
      <path d="M6 14.5c0 2.5 2 4.5 6 4.5s6-2 6-4.5" />
    </>
  ),
  flag: (
    <>
      <path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z" />
      <path d="M4 22v-7" />
    </>
  ),
  masks: (
    <>
      <path d="M2 16s1-4 7-4 9 4 15 4 7-4 7-4" />
      <path d="M9 9h.01" />
      <path d="M15 9h.01" />
    </>
  ),
  eye: (
    <>
      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
      <circle cx="12" cy="12" r="3" />
    </>
  ),
  star: (
    <>
      <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
    </>
  ),
  link: (
    <>
      <path d="M10 13a5 5 0 007.54.54l3-3a5 5 0 00-7.07-7.07l-1.72 1.71" />
      <path d="M14 11a5 5 0 00-7.54-.54l-3 3a5 5 0 007.07 7.07l1.71-1.71" />
    </>
  ),
  scale: (
    <>
      <path d="M12 3v18" />
      <path d="M5 7h14" />
      <path d="M7 12h10" />
      <path d="M9 17h6" />
    </>
  ),
  trending: (
    <>
      <path d="M23 6l-9.5 9.5-5-5L1 18" />
      <path d="M17 6h6v6" />
    </>
  ),
  target: (
    <>
      <circle cx="12" cy="12" r="10" />
      <circle cx="12" cy="12" r="6" />
      <circle cx="12" cy="12" r="2" />
    </>
  ),
  lock: (
    <>
      <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
      <path d="M7 11V7a5 5 0 0110 0v4" />
    </>
  ),
  zap: (
    <>
      <path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z" />
    </>
  ),
  alert: (
    <>
      <path d="M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z" />
      <path d="M12 9v4" />
      <path d="M12 17h.01" />
    </>
  ),
  attach: (
    <>
      <path d="M21.44 11.05l-9.19 9.19a6 6 0 01-8.49-8.49l9.19-9.19a4 4 0 015.66 5.66l-9.2 9.19a2 2 0 01-2.83-2.83l8.49-8.48" />
    </>
  ),
  check: (
    <>
      <path d="M20 6L9 17l-5-5" />
    </>
  ),
};

export function DeepReadIcon({ name, size, className }: { name: DeepReadIconName; size?: number; className?: string }) {
  return (
    <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[color:var(--theme-accent)]/10">
      <Icon size={size} className={className}>
        {paths[name]}
      </Icon>
    </span>
  );
}
