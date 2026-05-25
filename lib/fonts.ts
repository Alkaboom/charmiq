import { Bricolage_Grotesque } from 'next/font/google';
import localFont from 'next/font/local';

/** Load Geist from package files directly — avoids `geist/font/sans` ESM webpack issues on Next 14. */
export const geistSans = localFont({
  src: '../node_modules/geist/dist/fonts/geist-sans/Geist-Variable.woff2',
  variable: '--font-geist-sans',
  weight: '100 900',
  display: 'swap',
});

export const bricolage = Bricolage_Grotesque({
  subsets: ['latin'],
  variable: '--font-display',
  display: 'swap',
});

/** Apply to `<html>` — Geist (body) + Bricolage (display) CSS variables. */
export const fontVariables = `${geistSans.variable} ${bricolage.variable}`;
