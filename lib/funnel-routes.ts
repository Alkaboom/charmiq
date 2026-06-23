/** Routes that render full-screen without AppShell (nav, phone frame, view toggle). */
export const STANDALONE_ROUTES = [
  '/',
  '/login',
  '/signup',
  '/forgot-password',
  '/welcome',
  '/onboarding',
  '/upgrade',
] as const;

/** Pricing funnel — always use Instagram Light (white) chrome. */
export function isFunnelLightPath(pathname: string): boolean {
  return pathname === '/upgrade' || pathname.startsWith('/upgrade/');
}

/** Onboarding quiz — always dark chrome (signed-in users otherwise get IG Light text remap). */
export function isFunnelDarkPath(pathname: string): boolean {
  return pathname === '/onboarding' || pathname.startsWith('/onboarding/');
}

export function isStandaloneRoute(pathname: string): boolean {
  return (STANDALONE_ROUTES as readonly string[]).includes(pathname);
}
