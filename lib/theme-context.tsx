'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';

import { createClient } from '@/lib/supabase/client';
import {
  STORAGE_KEY,
  cssEntriesFromTokens,
  themes,
  type ThemeId,
  type ThemeTokens,
} from '@/lib/theme-shared';

export type { ThemeId, ThemeTokens };

async function fetchUsageIsAdmin(): Promise<boolean> {
  try {
    const res = await fetch('/api/usage');
    if (!res.ok) return false;
    const u = (await res.json()) as { isAdmin?: boolean };
    return u.isAdmin === true;
  } catch {
    return false;
  }
}

export { themes };

function syncBrowserChrome(t: ThemeTokens) {
  if (typeof document === 'undefined') return;
  const light = t.appBackground === '#FFFFFF';
  const metaTheme = document.querySelector('meta[name="theme-color"]');
  if (metaTheme) metaTheme.setAttribute('content', light ? '#FFFFFF' : '#0A0A0F');
  const apple = document.querySelector('meta[name="apple-mobile-web-app-status-bar-style"]');
  if (apple) apple.setAttribute('content', light ? 'default' : 'black-translucent');
}

function applyCssVars(t: ThemeTokens) {
  if (typeof document === 'undefined') return;
  const r = document.documentElement;
  for (const [key, val] of cssEntriesFromTokens(t)) {
    r.style.setProperty(key, val);
  }
  r.dataset.theme = t.appBackground === '#FFFFFF' ? 'light' : 'dark';
  syncBrowserChrome(t);
}

type ThemeContextValue = {
  themeId: ThemeId;
  theme: ThemeTokens;
  setTheme: (id: ThemeId) => void;
};

const ThemeContext = createContext<ThemeContextValue | null>(null);

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [themeId, setThemeIdState] = useState<ThemeId>('default');

  useEffect(() => {
    const saved = localStorage.getItem(STORAGE_KEY) as ThemeId | null;
    if (saved && themes[saved]) {
      setThemeIdState(saved);
      applyCssVars(themes[saved]);
    } else {
      applyCssVars(themes.default);
    }
  }, []);

  /** Non-admin accounts cannot use theme personalisation — reset to CharmIQ default. */
  useEffect(() => {
    const supabase = createClient();

    async function enforceAdminThemeOnly() {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) return;
      const admin = await fetchUsageIsAdmin();
      if (!admin) {
        setThemeIdState('default');
        localStorage.removeItem(STORAGE_KEY);
        applyCssVars(themes.default);
      }
    }

    void enforceAdminThemeOnly();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(() => {
      void enforceAdminThemeOnly();
    });

    return () => {
      subscription.unsubscribe();
    };
  }, []);

  const theme = themes[themeId];

  useEffect(() => {
    applyCssVars(theme);
  }, [theme]);

  const setTheme = useCallback((id: ThemeId) => {
    setThemeIdState(id);
    localStorage.setItem(STORAGE_KEY, id);
    applyCssVars(themes[id]);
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
