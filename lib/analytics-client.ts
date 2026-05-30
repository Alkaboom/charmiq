'use client';

import type { AnalyticsEventName } from '@/lib/analytics-events';

const VISITOR_KEY = 'charmiq_vid';
const SESSION_KEY = 'charmiq_sid';

function randomId(): string {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  return `v_${Date.now()}_${Math.random().toString(36).slice(2, 11)}`;
}

export function getAnalyticsVisitorId(): string {
  if (typeof window === 'undefined') return '';
  try {
    let id = localStorage.getItem(VISITOR_KEY);
    if (!id) {
      id = randomId();
      localStorage.setItem(VISITOR_KEY, id);
    }
    return id;
  } catch {
    return randomId();
  }
}

function getSessionId(): string {
  if (typeof window === 'undefined') return '';
  try {
    let id = sessionStorage.getItem(SESSION_KEY);
    if (!id) {
      id = randomId();
      sessionStorage.setItem(SESSION_KEY, id);
    }
    return id;
  } catch {
    return randomId();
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
