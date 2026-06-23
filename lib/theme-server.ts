import 'server-only';

import type { CSSProperties } from 'react';

import { cookies, headers } from 'next/headers';

import { createClient } from '@/lib/supabase/server';
import { isFunnelDarkPath, isFunnelLightPath } from '@/lib/funnel-routes';
import {
  STORAGE_KEY,
  cssEntriesFromTokens,
  isLightTheme,
  resolveThemeId,
  themes,
  type ThemeId,
} from '@/lib/theme-shared';

/** Resolve theme on the server so the first HTML paint matches the signed-in palette. */
export async function resolveServerThemeId(): Promise<ThemeId> {
  const pathname = headers().get('x-pathname') ?? '';
  if (isFunnelDarkPath(pathname)) return 'default';
  if (isFunnelLightPath(pathname)) return 'instagram-light';

  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const saved = cookies().get(STORAGE_KEY)?.value as ThemeId | undefined;
  return resolveThemeId(saved && themes[saved] ? saved : null, !!user);
}

export function themeRootStyle(themeId: ThemeId): CSSProperties {
  const t = themes[themeId];
  const style: Record<string, string> = {
    backgroundColor: t.appBackground,
    color: t.textColor,
  };
  for (const [key, val] of cssEntriesFromTokens(t)) {
    style[key] = val;
  }
  return style as CSSProperties;
}

export function themeColorMeta(themeId: ThemeId): string {
  const t = themes[themeId];
  return isLightTheme(t) ? t.appBackground : '#0A0A0F';
}
