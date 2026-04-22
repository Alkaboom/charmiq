import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'CharmIQ — AI Dating Coach',
    short_name: 'CharmIQ',
    description:
      'Upload your screenshots. Pick your style. Get 3 perfect replies instantly.',
    /* Installed-app entry point — a dedicated welcome/paywall experience. */
    start_url: '/welcome?source=pwa',
    scope: '/',
    display: 'standalone',
    orientation: 'portrait',
    background_color: '#0A0A0F',
    theme_color: '#0A0A0F',
    categories: ['lifestyle', 'social', 'productivity'],
    icons: [
      { src: '/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
      { src: '/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
      { src: '/icon-maskable-192.png', sizes: '192x192', type: 'image/png', purpose: 'maskable' },
      { src: '/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
  };
}
