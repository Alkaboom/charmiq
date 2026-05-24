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
  DEFAULT_SIGNED_OUT_THEME,
  STORAGE_KEY,
  applyThemeToDocument,
  hasSupabaseSessionCookie,
  resolveThemeId,
  themes,
  type ThemeId,
  type ThemeTokens,
} from '@/lib/theme-shared';

export type { ThemeId, ThemeTokens };

export { themes };

type ThemeContextValue = {
  themeId: ThemeId;
  theme: ThemeTokens;
  setTheme: (id: ThemeId) => void;
};

const ThemeContext = createContext<ThemeContextValue | null>(null);

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [themeId, setThemeIdState] = useState<ThemeId>(DEFAULT_SIGNED_OUT_THEME);

  useLayoutEffect(() => {
    const supabase = createClient();

    const applyForSession = (isSignedIn: boolean) => {
      const saved = localStorage.getItem(STORAGE_KEY) as ThemeId | null;
      const id = resolveThemeId(saved, isSignedIn);
      setThemeIdState(id);
      applyThemeToDocument(id);
      if (isSignedIn && (!saved || !themes[saved])) {
        localStorage.setItem(STORAGE_KEY, id);
      }
    };

    applyForSession(hasSupabaseSessionCookie());

    void supabase.auth.getSession().then(({ data: { session } }) => {
      applyForSession(!!session);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      applyForSession(!!session);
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
