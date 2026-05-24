'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

import { useTheme } from '@/lib/theme-context';

import { BottomNav } from './BottomNav';
import { useDevPreview } from './DevPreviewProvider';
import { ViewToggle } from './ViewToggle';
import { useViewMode } from './ViewModeProvider';

const SIDEBAR_ITEMS = [
  { href: '/dashboard', label: 'Home', icon: 'M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-4 0a1 1 0 01-1-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 01-1 1' },
  { href: '/chats', label: 'Chats', icon: 'M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z' },
  { href: '/create', label: 'Create', icon: 'M12 4v16m8-8H4' },
  { href: '/paraphrase', label: 'Rephrase', icon: 'M16.862 4.487l1.687-1.688a1.875 1.875 0 112.652 2.652L10.582 16.07a4.5 4.5 0 01-1.897 1.13L6 18l.8-2.685a4.5 4.5 0 011.13-1.897l8.932-8.931zm0 0L19.5 7.125M18 14v4.75A2.25 2.25 0 0115.75 21H5.25A2.25 2.25 0 013 18.75V8.25A2.25 2.25 0 015.25 6H10' },
  { href: '/settings', label: 'Settings', icon: 'M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.066 2.573c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.573 1.066c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.066-2.573c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z M15 12a3 3 0 11-6 0 3 3 0 016 0z' },
] as const;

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
            {SIDEBAR_ITEMS.map((item) => {
              const active =
                item.href === '/dashboard'
                  ? pathname === '/dashboard'
                  : item.href === '/chats'
                    ? pathname === '/chats' || pathname.startsWith('/chat/')
                    : pathname === item.href || pathname.startsWith(`${item.href}/`);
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
        <main className="ml-16 flex h-screen min-h-0 flex-1 flex-col overflow-hidden bg-background view-transition">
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
