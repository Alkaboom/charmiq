/** Theme palette + CSS bridge — imported by ThemeProvider and ThemeBootstrap (no React). */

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
  textColor: string;
  subtextColor: string;
  voicePillInactiveBg?: string;
  voicePillInactiveBorder?: string;
  voicePillInactiveText?: string;
  voicePillActiveBg?: string;
  voicePillActiveBorder?: string;
  voicePillActiveText?: string;
  voiceFreakBg?: string;
  voiceFreakBorder?: string;
  voiceFreakText?: string;
  voiceFreakActiveBg?: string;
  voiceFreakActiveBorder?: string;
  voiceFreakActiveText?: string;
};

export const STORAGE_KEY = 'charmiq_theme';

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
  /** Pure white chrome — soft gray body copy (no pure black). */
  'instagram-light': {
    name: 'Instagram Light',
    appBackground: '#FFFFFF',
    cardBackground: '#F2F2F2',
    sentBubble: '#3797F0',
    sentText: '#FFFFFF',
    receivedBubble: '#E8E8E8',
    receivedText: '#525866',
    replyCardBackground: '#EFEFEF',
    replyCardBorder: 'rgba(55,151,240,0.22)',
    accent: '#3797F0',
    navBackground: '#FFFFFF',
    inputBackground: '#EDEDED',
    timestampColor: 'rgba(115,115,115,0.82)',
    nameColor: 'rgba(115,115,115,0.78)',
    textColor: '#525866',
    subtextColor: '#8E949E',
    voicePillInactiveBg: '#E8E8E8',
    voicePillInactiveBorder: '#DCDCDC',
    voicePillInactiveText: '#5C6370',
    voicePillActiveBg: '#E8F3FE',
    voicePillActiveBorder: '#3797F0',
    voicePillActiveText: '#2563EB',
    voiceFreakBg: '#FFECE8',
    voiceFreakBorder: '#FFD4C9',
    voiceFreakText: '#7A808A',
    voiceFreakActiveBg: '#FFE0DA',
    voiceFreakActiveBorder: '#3797F0',
    voiceFreakActiveText: '#6B7280',
  },
};

/** Maps palette tokens to CSS custom properties used across the app. */
export function cssEntriesFromTokens(t: ThemeTokens): [string, string][] {
  return [
    ['--app-bg', t.appBackground],
    ['--card-bg', t.cardBackground],
    ['--sent-bubble', t.sentBubble],
    ['--sent-text', t.sentText],
    ['--received-bubble', t.receivedBubble],
    ['--received-text', t.receivedText],
    ['--reply-card-bg', t.replyCardBackground],
    ['--reply-card-border', t.replyCardBorder],
    ['--theme-accent', t.accent],
    ['--nav-bg', t.navBackground],
    ['--input-bg', t.inputBackground],
    ['--ts-color', t.timestampColor],
    ['--name-color', t.nameColor],
    ['--theme-text', t.textColor],
    ['--theme-subtext', t.subtextColor],
  ];
}

/** Inline script for beforeInteractive — avoids flash of dark default theme when IG Light is saved. */
export function buildInstagramLightBootstrapScript(): string {
  const t = themes['instagram-light'];
  const sets = cssEntriesFromTokens(t)
    .map(([k, v]) => `el.style.setProperty(${JSON.stringify(k)}, ${JSON.stringify(v)});`)
    .join('');
  const bg = t.appBackground;
  return `(function(){try{if(localStorage.getItem(${JSON.stringify(STORAGE_KEY)})!==${JSON.stringify('instagram-light')})return;var el=document.documentElement;el.dataset.theme='light';${sets}var m=document.querySelector('meta[name="theme-color"]');if(m)m.setAttribute('content',${JSON.stringify(bg)});var a=document.querySelector('meta[name="apple-mobile-web-app-status-bar-style"]');if(a)a.setAttribute('content','default');}catch(e){}})();`;
}
