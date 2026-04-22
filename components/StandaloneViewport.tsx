'use client';

import { useEffect } from 'react';

/**
 * When the app is launched as an installed PWA / TWA (display-mode: standalone
 * or iOS Safari's `navigator.standalone`), lock the viewport so the user can't
 * pinch-to-zoom — this makes the experience feel like a native app.
 * On the regular website (browser tab) nothing changes.
 */
export function StandaloneViewport() {
  useEffect(() => {
    if (typeof window === 'undefined') return;

    const isStandalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      (typeof window.navigator !== 'undefined' &&
        (window.navigator as Navigator & { standalone?: boolean }).standalone === true);

    if (!isStandalone) return;

    const existing = document.querySelector('meta[name="viewport"]');
    const locked =
      'width=device-width, initial-scale=1, maximum-scale=1, minimum-scale=1, user-scalable=no, viewport-fit=cover';

    if (existing) {
      existing.setAttribute('content', locked);
    } else {
      const m = document.createElement('meta');
      m.name = 'viewport';
      m.content = locked;
      document.head.appendChild(m);
    }

    document.documentElement.setAttribute('data-standalone', 'true');
  }, []);

  return null;
}
