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

export type ThemeId = 'default' | 'instagram-dark' | 'instagram-light';

export type ThemeTokens = {
  name: string;
  appBackground: string;
  cardBackground: string;
  sentBubble: string;
  sentText: string;
  receivedBubble: string;
  receivedText: string;
  replyCardBackground: string;
  replyCardBorder: string;
  accent: string;
  navBackground: string;
  inputBackground: string;
  timestampColor: string;
  nameColor: string;
  /** Primary UI text (white on dark themes, black on light) */
  textColor: string;
  /** Muted secondary text */
  subtextColor: string;
  /** Voice dock (Instagram Light only) — Charmer / Romantic / Smooth */
  voicePillInactiveBg?: string;
  voicePillInactiveBorder?: string;
  voicePillInactiveText?: string;
  voicePillActiveBg?: string;
  voicePillActiveBorder?: string;
  voicePillActiveText?: string;
  /** Freak — warm tint, gray label text */
  voiceFreakBg?: string;
  voiceFreakBorder?: string;
  voiceFreakText?: string;
  voiceFreakActiveBg?: string;
  voiceFreakActiveBorder?: string;
  voiceFreakActiveText?: string;
};

export const themes: Record<ThemeId, ThemeTokens> = {
  default: {
    name: 'CharmIQ',
    appBackground: '#0A0A0A',
    cardBackground: '#111118',
    sentBubble: '#1a472a',
    sentText: '#FFFFFF',
    receivedBubble: '#1a1a2e',
    receivedText: '#FFFFFF',
    replyCardBackground: '#111118',
    replyCardBorder: 'rgba(124,58,237,0.2)',
    accent: '#7C3AED',
    navBackground: 'rgba(0,0,0,0.85)',
    inputBackground: '#111118',
    timestampColor: 'rgba(255,255,255,0.35)',
    nameColor: 'rgba(255,255,255,0.45)',
    textColor: '#FFFFFF',
    subtextColor: '#9CA3AF',
  },
  'instagram-dark': {
    name: 'Instagram Dark',
    appBackground: '#000000',
    cardBackground: '#1C1C1C',
    sentBubble: '#3797F0',
    sentText: '#FFFFFF',
    receivedBubble: '#262626',
    receivedText: '#FFFFFF',
    replyCardBackground: '#1C1C1C',
    replyCardBorder: 'rgba(55,151,240,0.3)',
    accent: '#3797F0',
    navBackground: '#000000',
    inputBackground: '#1C1C1C',
    timestampColor: 'rgba(255,255,255,0.4)',
    nameColor: 'rgba(255,255,255,0.5)',
    textColor: '#FFFFFF',
    subtextColor: '#A8A8A8',
  },
  /** IG Light: pure white canvas, light-gray inputs & bubbles, black body copy */
  'instagram-light': {
    name: 'Instagram Light',
    appBackground: '#FFFFFF',
    cardBackground: '#F2F2F2',
    sentBubble: '#3797F0',
    sentText: '#FFFFFF',
    receivedBubble: '#E8E8E8',
    receivedText: '#000000',
    replyCardBackground: '#EFEFEF',
    replyCardBorder: 'rgba(55,151,240,0.22)',
    accent: '#3797F0',
    navBackground: '#FFFFFF',
    inputBackground: '#EDEDED',
    timestampColor: 'rgba(115,115,115,0.95)',
    nameColor: 'rgba(115,115,115,0.88)',
    textColor: '#000000',
    subtextColor: '#737373',
    voicePillInactiveBg: '#E8E8E8',
    voicePillInactiveBorder: '#DCDCDC',
    voicePillInactiveText: '#111111',
    voicePillActiveBg: '#E8F3FE',
    voicePillActiveBorder: '#3797F0',
    voicePillActiveText: '#0D47A1',
    voiceFreakBg: '#FFECE8',
    voiceFreakBorder: '#FFD4C9',
    voiceFreakText: '#6B6B6B',
    voiceFreakActiveBg: '#FFE0DA',
    voiceFreakActiveBorder: '#3797F0',
    voiceFreakActiveText: '#525252',
  },
};

const STORAGE_KEY = 'charmiq_theme';

type ThemeContextValue = {
  themeId: ThemeId;
  theme: ThemeTokens;
  setTheme: (id: ThemeId) => void;
};

const ThemeContext = createContext<ThemeContextValue | null>(null);

function applyCssVars(t: ThemeTokens) {
  if (typeof document === 'undefined') return;
  const r = document.documentElement;
  r.style.setProperty('--app-bg', t.appBackground);
  r.style.setProperty('--card-bg', t.cardBackground);
  r.style.setProperty('--sent-bubble', t.sentBubble);
  r.style.setProperty('--sent-text', t.sentText);
  r.style.setProperty('--received-bubble', t.receivedBubble);
  r.style.setProperty('--received-text', t.receivedText);
  r.style.setProperty('--reply-card-bg', t.replyCardBackground);
  r.style.setProperty('--reply-card-border', t.replyCardBorder);
  r.style.setProperty('--theme-accent', t.accent);
  r.style.setProperty('--nav-bg', t.navBackground);
  r.style.setProperty('--input-bg', t.inputBackground);
  r.style.setProperty('--ts-color', t.timestampColor);
  r.style.setProperty('--name-color', t.nameColor);
  r.style.setProperty('--theme-text', t.textColor);
  r.style.setProperty('--theme-subtext', t.subtextColor);
  r.dataset.theme =
    t.appBackground === '#FFFFFF' ? 'light' : 'dark';
}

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
