'use client';

import { useEffect } from 'react';

/**
 * Registers /sw.js at runtime. A live service worker is what unlocks Chrome's
 * native "Install app" prompt (the `beforeinstallprompt` event). Without this,
 * users have to use the browser menu manually.
 */
export function ServiceWorkerRegister() {
  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (process.env.NODE_ENV === 'development') return;
    if (!('serviceWorker' in navigator)) return;

    /* Wait until after initial paint so we never compete with hydration. */
    const register = () => {
      navigator.serviceWorker
        .register('/sw.js', { scope: '/' })
        .catch((err) => {
          console.warn('[sw] registration failed:', err);
        });
    };

    if (document.readyState === 'complete') {
      register();
    } else {
      window.addEventListener('load', register, { once: true });
    }
  }, []);

  return null;
}
