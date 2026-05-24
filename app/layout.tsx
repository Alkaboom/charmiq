import './globals.css';

import type { Metadata, Viewport } from 'next';
import { DM_Sans } from 'next/font/google';
import { Toaster } from 'sonner';

import { AppShell } from '@/components/AppShell';
import { DevPreviewProvider } from '@/components/DevPreviewProvider';
import { DevBanner, DevToolbar } from '@/components/DevToolbar';
import { ServiceWorkerRegister } from '@/components/ServiceWorkerRegister';
import { StandaloneViewport } from '@/components/StandaloneViewport';
import { ViewModeProvider } from '@/components/ViewModeProvider';
import { ThemeProvider } from '@/lib/theme-context';
import { buildThemeBootstrapScript, themes } from '@/lib/theme-shared';
import { resolveServerThemeId, themeColorMeta, themeRootStyle } from '@/lib/theme-server';

const dmSans = DM_Sans({
  subsets: ['latin'],
  variable: '--font-dm-sans',
  display: 'swap',
});

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? 'https://charmiqapp.online'),
  title: 'CharmIQ — Your AI Conversation Coach',
  description:
    'Train CharmIQ on real conversations, pick a coaching avatar, and get three polished reply options every time.',
  applicationName: 'CharmIQ',
  appleWebApp: {
    capable: true,
    title: 'CharmIQ',
    statusBarStyle: 'default',
  },
  manifest: '/manifest.webmanifest',
  openGraph: {
    title: 'CharmIQ — Your AI Conversation Coach',
    description: 'Upload your screenshots. Pick your style. Get 3 perfect replies instantly.',
    siteName: 'CharmIQ',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'CharmIQ — Your AI Conversation Coach',
    description: 'Upload your screenshots. Pick your style. Get 3 perfect replies instantly.',
  },
};

export const viewport: Viewport = {
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#FFFFFF' },
    { media: '(prefers-color-scheme: dark)', color: '#0A0A0F' },
  ],
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const themeId = await resolveServerThemeId();
  const t = themes[themeId];
  const htmlStyle = themeRootStyle(themeId);
  const isLight = t.appBackground === '#FFFFFF';

  return (
    <html
      lang="en"
      className={dmSans.variable}
      data-theme={isLight ? 'light' : 'dark'}
      data-theme-id={themeId}
      style={htmlStyle}
      suppressHydrationWarning
    >
      <head>
        <meta name="theme-color" content={themeColorMeta(themeId)} />
        <script dangerouslySetInnerHTML={{ __html: buildThemeBootstrapScript() }} />
      </head>
      <body
        className="min-h-screen bg-background font-sans antialiased"
        style={{ backgroundColor: 'var(--app-bg)', color: 'var(--theme-text)' }}
        suppressHydrationWarning
      >
        <StandaloneViewport />
        <ServiceWorkerRegister />
        <DevPreviewProvider>
          <DevBanner />
          <ViewModeProvider>
            <ThemeProvider initialThemeId={themeId}>
              <AppShell>{children}</AppShell>
            </ThemeProvider>
          </ViewModeProvider>
          <DevToolbar />
        </DevPreviewProvider>
        <Toaster richColors position="top-center" theme={isLight ? 'light' : 'dark'} />
      </body>
    </html>
  );
}
