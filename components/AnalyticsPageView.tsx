'use client';

import { useEffect } from 'react';

import type { AnalyticsEventName } from '@/lib/analytics-events';
import { trackClientEvent } from '@/lib/analytics-client';

type Props = {
  event: AnalyticsEventName;
  /** Dedupe key; defaults to event name (once per browser tab session). */
  sessionKey?: string;
};

/** Fire a single analytics page-view per tab session. */
export function AnalyticsPageView({ event, sessionKey }: Props) {
  useEffect(() => {
    const key = `charmiq_pv_${sessionKey ?? event}`;
    try {
      if (sessionStorage.getItem(key)) return;
      sessionStorage.setItem(key, '1');
    } catch {
      /* private mode */
    }
    trackClientEvent(event);
  }, [event, sessionKey]);

  return null;
}
