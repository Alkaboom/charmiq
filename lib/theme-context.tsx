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

import {
  STORAGE_KEY,
  cssEntriesFromTokens,
  themes,
  type ThemeId,
  type ThemeTokens,
} from '@/lib/theme-shared';

export type { ThemeId, ThemeTokens };

export { themes };

function syncBrowserChrome(t: ThemeTokens) {
  if (typeof document === 'undefined') return;
  const light = t.appBackground === '#FFFFFF';
  const metaTheme = document.querySelector('meta[name="theme-color"]');
  if (metaTheme) metaTheme.setAttribute('content', light ? '#FFFFFF' : '#0A0A0F');
  const apple = document.querySelector('meta[name="apple-mobile-web-app-status-bar-style"]');
  if (apple) apple.setAttribute('content', light ? 'default' : 'black-translucent');
}

function applyCssVars(themeId: ThemeId) {
  const t = themes[themeId];
  if (typeof document === 'undefined') return;
  const r = document.documentElement;
  for (const [key, val] of cssEntriesFromTokens(t)) {
    r.style.setProperty(key, val);
  }
  r.dataset.theme = t.appBackground === '#FFFFFF' ? 'light' : 'dark';
  r.dataset.themeId = themeId;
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
    const id = saved && themes[saved] ? saved : 'default';
    setThemeIdState(id);
    applyCssVars(id);
  }, []);

  const theme = themes[themeId];

  useEffect(() => {
    applyCssVars(themeId);
  }, [themeId]);

  const setTheme = useCallback((id: ThemeId) => {
    setThemeIdState(id);
    localStorage.setItem(STORAGE_KEY, id);
    applyCssVars(id);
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
