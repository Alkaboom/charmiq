'use client';

import { useEffect } from 'react';

/**
 * Registers /sw.js at runtime. A live service worker is what unlocks Chrome's
 * native "Install app" prompt (the `beforeinstallprompt` event). Without this,
 * users have to use the browser menu manually.
 */
function shouldRegisterServiceWorker(): boolean {
  if (process.env.NODE_ENV === 'production') return true;
  const host = window.location.hostname;
  return host === 'charmiqapp.online' || host === 'www.charmiqapp.online';
}

export function ServiceWorkerRegister() {
  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (!shouldRegisterServiceWorker()) return;
    if (!('serviceWorker' in navigator)) return;

    navigator.serviceWorker
      .register('/sw.js', { scope: '/' })
      .catch((err) => {
        console.warn('[sw] registration failed:', err);
      });
  }, []);

  return null;
}
