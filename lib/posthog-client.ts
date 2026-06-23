'use client';

import posthog from 'posthog-js';

const TRAFFIC_STORAGE_KEY = 'charmiq_traffic_source';

let initialized = false;

export function isPostHogEnabled(): boolean {
  if (typeof window === 'undefined') return false;
  const key = process.env.NEXT_PUBLIC_POSTHOG_KEY;
  if (!key?.trim()) return false;
  const host = window.location.hostname;
  // Local dev is gated — use production or set NEXT_PUBLIC_POSTHOG_ENABLE_LOCAL=true
  if ((host === 'localhost' || host === '127.0.0.1') && process.env.NEXT_PUBLIC_POSTHOG_ENABLE_LOCAL !== 'true') {
    return false;
  }
  return true;
}

function normalizeTrafficSource(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const s = raw.toLowerCase().trim();
  if (s.includes('instagram') || s === 'ig') return 'instagram';
  if (s.includes('tiktok') || s === 'tt') return 'tiktok';
  if (s.includes('youtube') || s === 'yt') return 'youtube';
  if (s === 'other') return 'other';
  return null;
}

/** From ?source= / utm_source, Dub params, or referrer. */
export function resolveTrafficSource(): string {
  if (typeof window === 'undefined') return 'other';

  try {
    const stored = sessionStorage.getItem(TRAFFIC_STORAGE_KEY);
    if (stored) return stored;
  } catch {
    /* private mode */
  }

  const params = new URLSearchParams(window.location.search);
  const fromParam =
    normalizeTrafficSource(params.get('source')) ??
    normalizeTrafficSource(params.get('utm_source')) ??
    normalizeTrafficSource(params.get('ref'));

  if (fromParam) {
    persistTrafficSource(fromParam);
    return fromParam;
  }

  if (params.get('dub_id') || params.get('dub')) {
    const dubSource =
      normalizeTrafficSource(params.get('utm_source')) ?? normalizeTrafficSource(params.get('ref'));
    const resolved = dubSource ?? 'other';
    persistTrafficSource(resolved);
    return resolved;
  }

  const ref = document.referrer.toLowerCase();
  if (ref.includes('instagram.com')) {
    persistTrafficSource('instagram');
    return 'instagram';
  }
  if (ref.includes('tiktok.com')) {
    persistTrafficSource('tiktok');
    return 'tiktok';
  }
  if (ref.includes('youtube.com') || ref.includes('youtu.be')) {
    persistTrafficSource('youtube');
    return 'youtube';
  }
  if (ref.includes('dub.co') || ref.includes('dub.sh')) {
    persistTrafficSource('other');
    return 'other';
  }

  persistTrafficSource('other');
  return 'other';
}

export function persistTrafficSource(source: string): void {
  try {
    sessionStorage.setItem(TRAFFIC_STORAGE_KEY, source);
  } catch {
    /* ignore */
  }
}

export function ageBandFromQuizAnswer(code?: string): '18-22' | '22-28' | '28+' | undefined {
  if (!code) return undefined;
  if (code === 'A') return '18-22';
  if (code === 'B') return '22-28';
  if (code === 'C' || code === 'D' || code === 'E') return '28+';
  return undefined;
}

export function trafficSourceFromQuizAnswer(code?: string): string | undefined {
  if (code === 'A') return 'instagram';
  if (code === 'B') return 'tiktok';
  if (code === 'C') return 'youtube';
  if (code === 'D') return 'other';
  return undefined;
}

export function initPostHog(): void {
  if (initialized || !isPostHogEnabled()) return;

  const key = process.env.NEXT_PUBLIC_POSTHOG_KEY!.trim();
  const apiHost = (process.env.NEXT_PUBLIC_POSTHOG_HOST ?? 'https://us.i.posthog.com').replace(/\/$/, '');

  posthog.init(key, {
    api_host: apiHost,
    person_profiles: 'identified_only',
    capture_pageview: false,
    autocapture: false,
    persistence: 'localStorage+cookie',
  });

  initialized = true;

  const traffic = resolveTrafficSource();
  try {
    posthog.register({ traffic_source: traffic });
    posthog.setPersonProperties({ traffic_source: traffic });
  } catch {
    /* fire-and-forget */
  }
}

export function phCapture(event: string, properties?: Record<string, unknown>): void {
  try {
    if (!initialized) initPostHog();
    if (!isPostHogEnabled()) return;
    posthog.capture(event, properties);
  } catch {
    /* fire-and-forget */
  }
}

export function phIdentify(userId: string): void {
  try {
    if (!initialized) initPostHog();
    if (!isPostHogEnabled()) return;
    posthog.identify(userId);
  } catch {
    /* fire-and-forget */
  }
}

export function phSetPersonProperties(props: Record<string, string | undefined>): void {
  try {
    if (!initialized) initPostHog();
    if (!isPostHogEnabled()) return;
    const clean = Object.fromEntries(
      Object.entries(props).filter((entry): entry is [string, string] => Boolean(entry[1])),
    );
    if (Object.keys(clean).length === 0) return;
    posthog.setPersonProperties(clean);
    posthog.register(clean);
  } catch {
    /* fire-and-forget */
  }
}

export function phSignupCompleted(userId: string): void {
  phIdentify(userId);
  phCapture('signup_completed');
}

export { posthog };
