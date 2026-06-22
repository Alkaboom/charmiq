'use client';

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
import { isFunnelLightPath } from '@/lib/funnel-routes';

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
  const [themeId, setThemeIdState] = useState<ThemeId>(() => {
    if (typeof window !== 'undefined') {
      return themeIdFromDom() ?? readInitialThemeId();
    }
    return initialThemeId ?? readInitialThemeId();
  });

  useLayoutEffect(() => {
    const supabase = createClient();

    const applyForSession = (isSignedIn: boolean) => {
      const saved = localStorage.getItem(STORAGE_KEY) as ThemeId | null;
      const pathname = window.location.pathname;
      const id = resolveThemeId(saved, isSignedIn, pathname);
      setThemeIdState(id);
      applyThemeToDocument(id);
      if (isSignedIn && (!saved || !themes[saved]) && !isFunnelLightPath(pathname)) {
        localStorage.setItem(STORAGE_KEY, id);
      }
    };

    const domId = themeIdFromDom();
    if (domId) {
      setThemeIdState(domId);
    }

    void supabase.auth.getSession().then(({ data: { session } }) => {
      if (session) {
        applyForSession(true);
      } else if (!hasSupabaseSessionCookie()) {
        applyForSession(false);
      }
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'SIGNED_OUT') {
        applyForSession(false);
        return;
      }
      if (session) {
        applyForSession(true);
      }
    });

    return () => subscription.unsubscribe();
  }, []);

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
