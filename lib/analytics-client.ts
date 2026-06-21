'use client';

import type { AnalyticsEventName } from '@/lib/analytics-events';
import { ANALYTICS_VISITOR_COOKIE, createAnalyticsVisitorId } from '@/lib/analytics-visitor';

const VISITOR_KEY = 'charmiq_vid';
const SESSION_KEY = 'charmiq_sid';

function readCookie(name: string): string | null {
  if (typeof document === 'undefined') return null;
  const match = document.cookie.match(new RegExp(`(?:^|; )${name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}=([^;]*)`));
  return match ? decodeURIComponent(match[1]) : null;
}

function writeCookie(name: string, value: string): void {
  document.cookie = `${name}=${encodeURIComponent(value)}; path=/; max-age=${60 * 60 * 24 * 365}; samesite=lax`;
}

export function getAnalyticsVisitorId(): string {
  if (typeof window === 'undefined') return '';
  try {
    const fromCookie = readCookie(ANALYTICS_VISITOR_COOKIE);
    if (fromCookie) {
      localStorage.setItem(VISITOR_KEY, fromCookie);
      return fromCookie;
    }
    let id = localStorage.getItem(VISITOR_KEY);
    if (!id) {
      id = createAnalyticsVisitorId();
      localStorage.setItem(VISITOR_KEY, id);
    }
    writeCookie(ANALYTICS_VISITOR_COOKIE, id);
    return id;
  } catch {
    return createAnalyticsVisitorId();
  }
}

function getSessionId(): string {
  if (typeof window === 'undefined') return '';
  try {
    let id = sessionStorage.getItem(SESSION_KEY);
    if (!id) {
      id = createAnalyticsVisitorId();
      sessionStorage.setItem(SESSION_KEY, id);
    }
    return id;
  } catch {
    return createAnalyticsVisitorId();
  }
}

export function trackClientEvent(
  eventName: AnalyticsEventName | string,
  meta?: Record<string, unknown>,
): void {
  if (typeof window === 'undefined') return;
  const body = {
    eventName,
    visitorId: getAnalyticsVisitorId(),
    sessionId: getSessionId(),
    path: window.location.pathname,
    meta: {
      ...meta,
      referrer: document.referrer || undefined,
      utm_source: new URLSearchParams(window.location.search).get('utm_source') ?? undefined,
      utm_medium: new URLSearchParams(window.location.search).get('utm_medium') ?? undefined,
      utm_campaign: new URLSearchParams(window.location.search).get('utm_campaign') ?? undefined,
    },
  };
  void fetch('/api/analytics/track', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
    keepalive: true,
  }).catch(() => {});
}
