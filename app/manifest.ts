import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  const m = {
    /* Stable identity for this app across origins/installs. Required by
       PWABuilder and the Play Store so the app's identity never shifts. */
    id: '/',

    name: 'CharmIQ — AI Dating Coach',
    short_name: 'CharmIQ',
    description:
      'Upload your screenshots. Pick your style. Get 3 perfect replies instantly.',

    /* Installed-app entry point — dashboard for logged in users, landing for new users */
    start_url: '/dashboard?source=pwa',
    scope: '/',
    display: 'standalone',
    orientation: 'portrait',
    background_color: '#0A0A0F',
    theme_color: '#0A0A0F',
    categories: ['lifestyle', 'social', 'productivity'],

    icons: [
      {
        src: '/icons/icon-192.png',
        sizes: '192x192',
        type: 'image/png',
        purpose: 'any',
      },
      {
        src: '/icons/icon-512.png',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'any',
      },
      {
        src: '/icons/icon-maskable-192.png',
        sizes: '192x192',
        type: 'image/png',
        purpose: 'maskable',
      },
      {
        src: '/icons/icon-maskable-512.png',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'maskable',
      },
    ],

    /* Store listing preview — at least 2 required by the Play Store + PWABuilder.
       Replace these placeholder images with real app screenshots before launch. */
    screenshots: [
      {
        src: '/screenshots/screen1.png',
        sizes: '1080x1920',
        type: 'image/png',
        form_factor: 'narrow',
        label: 'CharmIQ home — pick your avatar and get 3 perfect replies',
      },
      {
        src: '/screenshots/screen2.png',
        sizes: '1080x1920',
        type: 'image/png',
        form_factor: 'narrow',
        label: 'CharmIQ chat — generate tailored responses in seconds',
      },
    ],
  };

  /* Cast: Next.js 14's MetadataRoute.Manifest type is behind the spec
     (missing `form_factor` / `label` on screenshots). Our values are all
     valid per the W3C manifest spec + PWABuilder. */
  return m as unknown as MetadataRoute.Manifest;
}
