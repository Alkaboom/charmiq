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

/** True for Instagram Light and other white/off-white app backgrounds. */
export function isLightTheme(t: Pick<ThemeTokens, 'appBackground'>): boolean {
  return t.appBackground === '#FFFFFF' || t.appBackground === '#FAFAFA';
}

function surfaceBorderFor(t: ThemeTokens): string {
  return isLightTheme(t) ? 'rgba(0,0,0,0.06)' : 'rgba(255,255,255,0.06)';
}

export const STORAGE_KEY = 'charmiq_theme';

export const DEFAULT_SIGNED_IN_THEME: ThemeId = 'instagram-light';
export const DEFAULT_SIGNED_OUT_THEME: ThemeId = 'default';

import { isFunnelDarkPath, isFunnelLightPath } from '@/lib/funnel-routes';

/** Signed-in users get Instagram Light until they pick a theme; signed-out visitors stay on CharmIQ. */
export function resolveThemeId(
  saved: ThemeId | null | undefined,
  isSignedIn: boolean,
  pathname?: string,
): ThemeId {
  if (pathname && isFunnelDarkPath(pathname)) return DEFAULT_SIGNED_OUT_THEME;
  if (pathname && isFunnelLightPath(pathname)) return 'instagram-light';
  if (!isSignedIn) return DEFAULT_SIGNED_OUT_THEME;
  if (saved && themes[saved]) return saved;
  return DEFAULT_SIGNED_IN_THEME;
}

export function hasSupabaseSessionCookie(): boolean {
  if (typeof document === 'undefined') return false;
  return /(?:^|;\s*)sb-[^=]+-auth-token/.test(document.cookie);
}

/** Read theme from bootstrap attributes, then localStorage + session. */
export function readInitialThemeId(): ThemeId {
  if (typeof window === 'undefined') return DEFAULT_SIGNED_OUT_THEME;
  const fromDom = document.documentElement.dataset.themeId as ThemeId | undefined;
  if (fromDom && themes[fromDom]) return fromDom;
  const saved = localStorage.getItem(STORAGE_KEY) as ThemeId | null;
  return resolveThemeId(saved, hasSupabaseSessionCookie());
}

/** Apply palette tokens to `<html>` — shared by ThemeProvider and bootstrap script. */
export function applyThemeToDocument(themeId: ThemeId): void {
  const t = themes[themeId];
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  for (const [key, val] of cssEntriesFromTokens(t)) {
    root.style.setProperty(key, val);
  }
  const light = isLightTheme(t);
  root.dataset.theme = light ? 'light' : 'dark';
  root.dataset.themeId = themeId;
  document.cookie = `${STORAGE_KEY}=${themeId}; path=/; max-age=31536000; SameSite=Lax`;
  const metaTheme = document.querySelector('meta[name="theme-color"]');
  if (metaTheme) metaTheme.setAttribute('content', light ? t.appBackground : '#0A0A0F');
  const apple = document.querySelector('meta[name="apple-mobile-web-app-status-bar-style"]');
  if (apple) apple.setAttribute('content', light ? 'default' : 'black-translucent');
}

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
  /** Matches IG DM light: white chrome, ~#EFEFEF incoming bubbles, near-black bubble copy. */
  'instagram-light': {
    name: 'Instagram Light',
    appBackground: '#FAFAFA',
    cardBackground: '#FFFFFF',
    sentBubble: '#3797F0',
    sentText: '#FFFFFF',
    receivedBubble: '#EFEFEF',
    receivedText: '#262626',
    replyCardBackground: '#FFFFFF',
    replyCardBorder: 'rgba(55,151,240,0.25)',
    accent: '#3797F0',
    navBackground: '#FFFFFF',
    inputBackground: '#F5F5F5',
    timestampColor: 'rgba(142,142,147,0.95)',
    nameColor: 'rgba(60,60,67,0.6)',
    textColor: '#171717',
    subtextColor: '#8E8E93',
    voicePillInactiveBg: '#EFEFEF',
    voicePillInactiveBorder: '#E5E5E5',
    voicePillInactiveText: '#262626',
    voicePillActiveBg: '#3797F0',
    voicePillActiveBorder: '#3797F0',
    voicePillActiveText: '#FFFFFF',
    voiceFreakBg: '#FFECE8',
    voiceFreakBorder: '#FFD4C9',
    voiceFreakText: '#6E6E73',
    voiceFreakActiveBg: '#FFE0DA',
    voiceFreakActiveBorder: '#3797F0',
    voiceFreakActiveText: '#636366',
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
    ['--surface-border', surfaceBorderFor(t)],
    ['--dr-track', isLightTheme(t) ? 'rgba(0,0,0,0.08)' : 'rgba(255,255,255,0.1)'],
    ['--dr-grid', isLightTheme(t) ? 'rgba(0,0,0,0.05)' : 'rgba(255,255,255,0.06)'],
    ['--dr-muted', isLightTheme(t) ? 'rgba(0,0,0,0.42)' : 'rgba(255,255,255,0.5)'],
  ];
}

/** Inline script in `<head>` — applies theme before first paint (signed-in users). */
export function buildThemeBootstrapScript(): string {
  const themeData = Object.fromEntries(
    Object.entries(themes).map(([id, t]) => [id, Object.fromEntries(cssEntriesFromTokens(t))]),
  );
  const validIds = JSON.stringify(Object.keys(themes));
  return `(function(){try{function hasSession(){return/(?:^|;\\s*)sb-[^=]+-auth-token/.test(document.cookie);}function readSavedTheme(key,valid){try{var fromLs=localStorage.getItem(key);if(fromLs&&valid.indexOf(fromLs)!==-1)return fromLs;var m=document.cookie.match(new RegExp('(?:^|; )'+key+'=([^;]*)'));if(m){var c=decodeURIComponent(m[1]);if(valid.indexOf(c)!==-1)return c;}}catch(e){}return null;}var themes=${JSON.stringify(themeData)};var key=${JSON.stringify(STORAGE_KEY)};var valid=${validIds};var el=document.documentElement;var preset=el.dataset.themeId;if(preset&&valid.indexOf(preset)!==-1&&themes[preset]){var pt=themes[preset];for(var pk in pt){if(Object.prototype.hasOwnProperty.call(pt,pk))el.style.setProperty(pk,pt[pk]);}return;}var path=window.location.pathname;if(path==='/onboarding'||path.indexOf('/onboarding/')===0){var dt=themes[${JSON.stringify(DEFAULT_SIGNED_OUT_THEME)}];if(dt){for(var dk in dt){if(Object.prototype.hasOwnProperty.call(dt,dk))el.style.setProperty(dk,dt[dk]);}el.dataset.theme='dark';el.dataset.themeId=${JSON.stringify(DEFAULT_SIGNED_OUT_THEME)};var metaOnb=document.querySelector('meta[name="theme-color"]');if(metaOnb)metaOnb.setAttribute('content','#0A0A0F');}return;}if(!hasSession())return;var saved=readSavedTheme(key,valid);var themeId=saved||${JSON.stringify(DEFAULT_SIGNED_IN_THEME)};var tokens=themes[themeId];if(!tokens)return;for(var k in tokens){if(Object.prototype.hasOwnProperty.call(tokens,k))el.style.setProperty(k,tokens[k]);}el.dataset.theme=themeId===${JSON.stringify('instagram-light')}?'light':'dark';el.dataset.themeId=themeId;var light=themeId===${JSON.stringify('instagram-light')};var meta=document.querySelector('meta[name="theme-color"]');if(meta)meta.setAttribute('content',light?tokens['--app-bg']:'#0A0A0F');}catch(e){}})();`;
}

/** @deprecated Use buildThemeBootstrapScript */
export function buildInstagramLightBootstrapScript(): string {
  return buildThemeBootstrapScript();
}
