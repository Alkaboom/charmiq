'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

import { APP_NAV_ITEMS, isNavActive } from '@/constants/app-nav';
import { useTheme } from '@/lib/theme-context';

import { BottomNav } from './BottomNav';
import { useDevPreview } from './DevPreviewProvider';
import { ViewToggle } from './ViewToggle';
import { useViewMode } from './ViewModeProvider';

const STANDALONE_ROUTES = ['/', '/login', '/signup', '/forgot-password', '/welcome', '/onboarding'];

function isDeepReadChat(pathname: string): boolean {
  return pathname.startsWith('/deep-read/') && pathname !== '/deep-read';
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const { mode } = useViewMode();
  const pathname = usePathname();
  const { theme } = useTheme();
  const { isDevMode } = useDevPreview();
  const isLight = theme.appBackground === '#FFFFFF';
  const isStandalone = STANDALONE_ROUTES.includes(pathname);
  const deepReadChat = isDeepReadChat(pathname);
  const devToolbarPad = deepReadChat && isDevMode ? 'pb-11' : '';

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
          <ViewToggle variant="sidebar" />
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
    <div
      className={
        deepReadChat
          ? `mx-auto flex h-[100dvh] max-w-[390px] flex-col overflow-hidden bg-background view-transition ${devToolbarPad}`
          : 'mx-auto min-h-screen max-w-[390px] bg-background pb-20 view-transition'
      }
    >
      {!deepReadChat ? (
        <div className="fixed bottom-[5.5rem] left-3 z-[60]">
          <ViewToggle variant="floating" />
        </div>
      ) : (
        <div className="fixed right-3 top-3 z-[60]">
          <ViewToggle variant="floating" />
        </div>
      )}
      <div className={`min-h-0 flex-1 ${deepReadChat ? 'flex flex-col overflow-hidden' : ''}`}>{children}</div>
      {!deepReadChat ? <BottomNav /> : null}
    </div>
  );
}
