import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  const m = {
    id: '/',
    lang: 'en',
    dir: 'ltr',

    name: 'CharmIQ — AI Dating Coach',
    short_name: 'CharmIQ',
    description:
      'Upload your screenshots. Pick your style. Get 3 perfect replies instantly.',

    start_url: '/?source=pwa',
    scope: '/',
    display: 'standalone',
    display_override: ['standalone', 'minimal-ui', 'browser'],
    orientation: 'portrait',
    background_color: '#0A0A0F',
    theme_color: '#0A0A0F',
    categories: ['lifestyle', 'social', 'productivity'],
    prefer_related_applications: false,

    launch_handler: {
      client_mode: 'navigate-existing',
    },

    icons: [
      {
        src: '/icons/icon-144.png',
        sizes: '144x144',
        type: 'image/png',
        purpose: 'any',
      },
      {
        src: '/icons/icon-192.png',
        sizes: '192x192',
        type: 'image/png',
        purpose: 'any',
      },
      {
        src: '/icons/icon-384.png',
        sizes: '384x384',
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

    shortcuts: [
      {
        name: 'Dashboard',
        short_name: 'Home',
        url: '/dashboard?source=pwa-shortcut',
        icons: [{ src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' }],
      },
      {
        name: 'New reply',
        short_name: 'Chat',
        url: '/chats?source=pwa-shortcut',
        icons: [{ src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' }],
      },
    ],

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

  return m as unknown as MetadataRoute.Manifest;
}
