/**
 * CharmIQ — minimal service worker.
 *
 * Purpose: satisfy Chrome's PWA install-ability criteria (a valid fetch
 * handler must exist) so the `beforeinstallprompt` event fires and the
 * user gets the native one-tap install sheet.
 *
 * Keep this lightweight — we deliberately don't cache dynamic content here
 * because CharmIQ relies on live API data. Navigation requests fall straight
 * through to the network; only static assets get opportunistic caching.
 */

const VERSION = 'charmiq-sw-v1';
const STATIC_CACHE = `static-${VERSION}`;

self.addEventListener('install', (event) => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(STATIC_CACHE).then((cache) =>
      cache.addAll([
        '/',
        '/dashboard',
        '/manifest.webmanifest',
        '/icons/icon-192.png',
        '/icons/icon-512.png',
      ]).catch(() => undefined)
    )
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(
        keys.filter((k) => k !== STATIC_CACHE).map((k) => caches.delete(k))
      );
      await self.clients.claim();
    })()
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);

  // Never intercept API / auth / webhook traffic — always go to the network.
  if (
    url.pathname.startsWith('/api/') ||
    url.pathname.startsWith('/auth/') ||
    url.pathname.startsWith('/_next/data/')
  ) {
    return;
  }

  // For navigation requests, use network-first with a cached fallback.
  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req).catch(() =>
        caches.match(req).then((cached) => cached || caches.match('/'))
      )
    );
    return;
  }

  // For static assets, try cache first, then network (and fill cache).
  if (url.origin === self.location.origin) {
    event.respondWith(
      caches.match(req).then(
        (cached) =>
          cached ||
          fetch(req).then((res) => {
            if (res.ok && res.type === 'basic') {
              const copy = res.clone();
              caches.open(STATIC_CACHE).then((cache) => cache.put(req, copy));
            }
            return res;
          })
      )
    );
  }
});
