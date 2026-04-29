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
import { ThemeBootstrap } from '@/components/ThemeBootstrap';
import { ThemeProvider } from '@/lib/theme-context';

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
    statusBarStyle: 'black-translucent',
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
  themeColor: '#0A0A0F',
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={dmSans.variable} style={{ backgroundColor: 'var(--app-bg)' }}>
      <body
        className="min-h-screen bg-background font-sans antialiased"
        style={{ backgroundColor: 'var(--app-bg)', color: 'var(--theme-text)' }}
      >
        <ThemeBootstrap />
        <StandaloneViewport />
        <ServiceWorkerRegister />
        <DevPreviewProvider>
          <DevBanner />
          <ViewModeProvider>
            <ThemeProvider>
              <AppShell>{children}</AppShell>
            </ThemeProvider>
          </ViewModeProvider>
          <DevToolbar />
        </DevPreviewProvider>
        <Toaster richColors position="top-center" theme="dark" />
      </body>
    </html>
  );
}
