'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

import { APP_NAV_ITEMS, isNavActive } from '@/constants/app-nav';
import { isStandaloneRoute } from '@/lib/funnel-routes';
import { MOBILE_FRAME_CLASS } from '@/lib/mobile-shell';
import { useTheme } from '@/lib/theme-context';
import { useStandaloneApp } from '@/lib/use-standalone-app';

import { BottomNav } from './BottomNav';
import { useDevPreview } from './DevPreviewProvider';
import { ViewToggle } from './ViewToggle';
import { useViewMode } from './ViewModeProvider';

function isDeepReadChat(pathname: string): boolean {
  return pathname.startsWith('/deep-read/') && pathname !== '/deep-read';
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const { mode } = useViewMode();
  const pathname = usePathname();
  const { theme } = useTheme();
  const { isDevMode } = useDevPreview();
  const isStandaloneApp = useStandaloneApp();
  const isLight = theme.appBackground === '#FFFFFF';
  const isStandalone = isStandaloneRoute(pathname);
  const deepReadChat = isDeepReadChat(pathname);
  if (isStandalone) {
    return <>{children}</>;
  }

  if (mode === 'desktop') {
    return (
      <div className="flex min-h-screen">
        <aside
          className={`fixed left-0 top-0 z-40 flex h-screen w-16 flex-col items-center border-r py-6 ${isLight ? 'border-black/10' : 'border-white/5'}`}
          style={{ backgroundColor: theme.navBackground }}
        >
          <span className="mb-8 text-sm font-bold" style={{ color: theme.accent }}>C</span>
          <div className="flex flex-1 flex-col items-center gap-4">
            {APP_NAV_ITEMS.map((item) => {
              const active = isNavActive(pathname, item.href);
              return (
                <Link
                  key={item.label}
                  href={item.href}
                  className={`flex h-10 w-10 items-center justify-center rounded-xl transition-colors ${
                    active ? '' : 'text-subtext hover:text-foreground'
                  }`}
                  style={active ? { backgroundColor: `${theme.accent}22`, color: theme.accent } : undefined}
                  title={item.label}
                >
                  <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                    <path strokeLinecap="round" strokeLinejoin="round" d={item.icon} />
                  </svg>
                </Link>
              );
            })}
          </div>
          {!isStandaloneApp ? <ViewToggle variant="sidebar" /> : null}
        </aside>
        <main
          className={`ml-16 flex flex-1 flex-col bg-background view-transition ${
            deepReadChat ? 'h-screen min-h-0 overflow-hidden' : 'min-h-screen overflow-y-auto'
          }`}
        >
          {children}
        </main>
      </div>
    );
  }

  return (
    <div className={`${MOBILE_FRAME_CLASS} view-transition ${isDevMode ? 'pb-11' : ''}`}>
      {!isStandaloneApp && !deepReadChat ? (
        <div className="absolute bottom-[calc(var(--app-bottom-nav-bar)+1rem+env(safe-area-inset-bottom,0px))] left-3 z-[60]">
          <ViewToggle variant="floating" />
        </div>
      ) : !isStandaloneApp && deepReadChat ? (
        <div className="absolute right-3 top-3 z-[60]">
          <ViewToggle variant="floating" />
        </div>
      ) : null}
      <div
        className={`min-h-0 flex-1 overflow-x-hidden ${
          deepReadChat ? 'flex flex-col overflow-hidden' : 'overflow-y-auto'
        }`}
      >
        {children}
      </div>
      <BottomNav inFrame />
    </div>
  );
}
