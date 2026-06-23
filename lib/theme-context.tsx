'use client';

import { usePathname } from 'next/navigation';
import {
  createContext,
  useCallback,
  useContext,
  useLayoutEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';

import { createClient } from '@/lib/supabase/client';
import {
  STORAGE_KEY,
  applyThemeToDocument,
  hasSupabaseSessionCookie,
  readInitialThemeId,
  resolveThemeId,
  themes,
  type ThemeId,
  type ThemeTokens,
} from '@/lib/theme-shared';
import { isFunnelDarkPath, isFunnelLightPath } from '@/lib/funnel-routes';

export type { ThemeId, ThemeTokens };

export { themes };

type ThemeContextValue = {
  themeId: ThemeId;
  theme: ThemeTokens;
  setTheme: (id: ThemeId) => void;
};

const ThemeContext = createContext<ThemeContextValue | null>(null);

function themeIdFromDom(): ThemeId | null {
  if (typeof document === 'undefined') return null;
  const fromDom = document.documentElement.dataset.themeId as ThemeId | undefined;
  return fromDom && themes[fromDom] ? fromDom : null;
}

export function ThemeProvider({
  children,
  initialThemeId,
}: {
  children: ReactNode;
  initialThemeId?: ThemeId;
}) {
  const pathname = usePathname();
  const [themeId, setThemeIdState] = useState<ThemeId>(() => {
    if (typeof window !== 'undefined') {
      return themeIdFromDom() ?? readInitialThemeId();
    }
    return initialThemeId ?? readInitialThemeId();
  });

  const applyForSession = useCallback((isSignedIn: boolean, path: string) => {
    const saved = localStorage.getItem(STORAGE_KEY) as ThemeId | null;
    const id = resolveThemeId(saved, isSignedIn, path);
    setThemeIdState(id);
    applyThemeToDocument(id);
    if (
      isSignedIn &&
      (!saved || !themes[saved]) &&
      !isFunnelLightPath(path) &&
      !isFunnelDarkPath(path)
    ) {
      localStorage.setItem(STORAGE_KEY, id);
    }
  }, []);

  useLayoutEffect(() => {
    const supabase = createClient();

    const domId = themeIdFromDom();
    if (domId) {
      setThemeIdState(domId);
    }

    void supabase.auth.getSession().then(({ data: { session } }) => {
      if (session) {
        applyForSession(true, window.location.pathname);
      } else if (!hasSupabaseSessionCookie()) {
        applyForSession(false, window.location.pathname);
      }
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'SIGNED_OUT') {
        applyForSession(false, window.location.pathname);
        return;
      }
      if (session) {
        applyForSession(true, window.location.pathname);
      }
    });

    return () => subscription.unsubscribe();
  }, [applyForSession]);

  useLayoutEffect(() => {
    void createClient().auth.getSession().then(({ data: { session } }) => {
      applyForSession(!!session, pathname);
    });
  }, [pathname, applyForSession]);

  const theme = themes[themeId];

  const setTheme = useCallback((id: ThemeId) => {
    setThemeIdState(id);
    localStorage.setItem(STORAGE_KEY, id);
    applyThemeToDocument(id);
  }, []);

  const value = useMemo(
    () => ({ themeId, theme, setTheme }),
    [themeId, theme, setTheme],
  );

  return (
    <ThemeContext.Provider value={value}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme(): ThemeContextValue {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    throw new Error('useTheme must be used within ThemeProvider');
  }
  return ctx;
}
