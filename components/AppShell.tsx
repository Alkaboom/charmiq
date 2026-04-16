'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

import { BottomNav } from './BottomNav';
import { ViewToggle } from './ViewToggle';
import { useViewMode } from './ViewModeProvider';

const SIDEBAR_ITEMS = [
  { href: '/dashboard', label: 'Home', icon: 'M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-4 0a1 1 0 01-1-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 01-1 1' },
  { href: '/create', label: 'Create', icon: 'M12 4v16m8-8H4' },
  { href: '/settings', label: 'Settings', icon: 'M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.066 2.573c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.573 1.066c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.066-2.573c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z M15 12a3 3 0 11-6 0 3 3 0 016 0z' },
] as const;

const STANDALONE_ROUTES = ['/', '/login', '/signup', '/forgot-password'];

export function AppShell({ children }: { children: React.ReactNode }) {
  const { mode } = useViewMode();
  const pathname = usePathname();
  const isStandalone = STANDALONE_ROUTES.includes(pathname);

  if (isStandalone) {
    return <>{children}</>;
  }

  if (mode === 'desktop') {
    return (
      <div className="flex min-h-screen">
        <aside className="fixed left-0 top-0 z-40 flex h-screen w-16 flex-col items-center border-r border-white/5 bg-[#0a0f0a] py-6">
          <span className="mb-8 text-sm font-bold text-accent">C</span>
          <div className="flex flex-1 flex-col items-center gap-4">
            {SIDEBAR_ITEMS.map((item) => {
              const active = pathname.startsWith(item.href);
              return (
                <Link
                  key={item.label}
                  href={item.href}
                  className={`flex h-10 w-10 items-center justify-center rounded-xl transition-colors ${
                    active ? 'bg-accent/10 text-accent' : 'text-subtext hover:text-white'
                  }`}
                  title={item.label}
                >
                  <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                    <path strokeLinecap="round" strokeLinejoin="round" d={item.icon} />
                  </svg>
                </Link>
              );
            })}
          </div>
          <ViewToggle />
        </aside>
        <main className="ml-16 flex-1 view-transition">{children}</main>
      </div>
    );
  }

  return (
    <div className="mx-auto min-h-screen max-w-[390px] pb-20 view-transition">
      <div className="fixed right-4 top-4 z-50">
        <ViewToggle />
      </div>
      {children}
      <BottomNav />
    </div>
  );
}
