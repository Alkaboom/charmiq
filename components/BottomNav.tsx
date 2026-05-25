'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

import { APP_NAV_ITEMS, isNavActive } from '@/constants/app-nav';
import { useTheme } from '@/lib/theme-context';

type BottomNavProps = {
  /** When true, nav lives inside the 390px mobile frame (not viewport-fixed). */
  inFrame?: boolean;
};

export function BottomNav({ inFrame = false }: BottomNavProps) {
  const pathname = usePathname();
  const { theme } = useTheme();
  const isLight = theme.appBackground === '#FFFFFF';

  return (
    <nav
      className={
        inFrame
          ? `z-50 w-full shrink-0 border-t pb-[env(safe-area-inset-bottom,0px)] ${isLight ? 'border-neutral-200' : 'border-white/[0.06]'}`
          : `fixed bottom-0 left-0 right-0 z-50 border-t pb-[env(safe-area-inset-bottom,0px)] backdrop-blur-md ${isLight ? 'border-neutral-200' : 'border-white/[0.06]'}`
      }
      style={{ backgroundColor: theme.navBackground }}
    >
      <div className={`flex h-14 items-center justify-around ${inFrame ? 'w-full' : 'mx-auto max-w-[390px] w-full'}`}>
        {APP_NAV_ITEMS.map((item) => {
          const active = isNavActive(pathname, item.href);
          return (
            <Link
              key={item.label}
              href={item.href}
              className={`relative flex min-w-0 flex-1 flex-col items-center gap-1 px-1 py-1.5 transition-colors ${
                active ? '' : 'text-subtext'
              }`}
              style={active ? { color: theme.accent } : undefined}
            >
              {active && (
                <span
                  className="absolute top-0 left-1/2 h-[3px] w-5 -translate-x-1/2 rounded-full"
                  style={{ backgroundColor: theme.accent }}
                />
              )}
              <svg className="h-5 w-5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d={item.icon} />
              </svg>
              <span className="max-w-full truncate text-[8px] font-medium">{item.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
