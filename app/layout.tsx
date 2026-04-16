import './globals.css';

import type { Metadata } from 'next';
import { DM_Sans } from 'next/font/google';
import { Toaster } from 'sonner';

import { AppShell } from '@/components/AppShell';
import { DevPreviewProvider } from '@/components/DevPreviewProvider';
import { DevBanner, DevToolbar } from '@/components/DevToolbar';
import { ViewModeProvider } from '@/components/ViewModeProvider';

const dmSans = DM_Sans({
  subsets: ['latin'],
  variable: '--font-dm-sans',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'CharmIQ — Your AI Conversation Coach',
  description:
    'Train CharmIQ on real conversations, pick a coaching avatar, and get three polished reply options every time.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={dmSans.variable} style={{ backgroundColor: '#0a0f0a' }}>
      <body
        className="min-h-screen bg-background font-sans text-white antialiased"
        style={{ backgroundColor: '#0a0f0a', color: '#ffffff' }}
      >
        <DevPreviewProvider>
          <DevBanner />
          <ViewModeProvider>
            <AppShell>{children}</AppShell>
          </ViewModeProvider>
          <DevToolbar />
        </DevPreviewProvider>
        <Toaster richColors position="top-center" theme="dark" />
      </body>
    </html>
  );
}
