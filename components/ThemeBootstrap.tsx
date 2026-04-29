/**
 * Applies Instagram Light CSS variables before React hydrates so the shell stays white
 * (avoids flash of default dark `--app-bg` from globals.css).
 */
import Script from 'next/script';

import { buildInstagramLightBootstrapScript } from '@/lib/theme-shared';

export function ThemeBootstrap() {
  return (
    <Script
      id="theme-bootstrap"
      strategy="beforeInteractive"
      dangerouslySetInnerHTML={{ __html: buildInstagramLightBootstrapScript() }}
    />
  );
}
