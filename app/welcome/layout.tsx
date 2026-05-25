import { DM_Sans } from 'next/font/google';

/** Landing / PWA welcome keeps pre-typography stack (no Bricolage). */
const landingSans = DM_Sans({
  subsets: ['latin'],
  variable: '--font-landing-sans',
  display: 'swap',
});

export default function WelcomeLayout({ children }: { children: React.ReactNode }) {
  return (
    <div
      className={`${landingSans.variable} min-h-screen font-sans antialiased`}
      style={{ fontFamily: 'var(--font-landing-sans), system-ui, sans-serif' }}
    >
      {children}
    </div>
  );
}
