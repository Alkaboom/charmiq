/** Short-lived cookie so OAuth callbacks keep the funnel destination (Supabase may strip query params). */
export const AUTH_NEXT_COOKIE = 'charmiq_auth_next';

export function resolvePostAuthDestination(
  searchParams: URLSearchParams,
  cookieValue?: string | null,
): string {
  const fromQuery = searchParams.get('next');
  if (fromQuery?.startsWith('/')) return fromQuery;

  const redirect = searchParams.get('redirect');
  const plan = searchParams.get('plan');
  if (redirect === 'upgrade' && plan) {
    return `/upgrade?plan=${encodeURIComponent(plan)}`;
  }

  if (cookieValue) {
    try {
      const decoded = decodeURIComponent(cookieValue);
      if (decoded.startsWith('/')) return decoded;
    } catch {
      /* ignore malformed cookie */
    }
  }

  return '/dashboard';
}

/** Call before OAuth redirect — server callback reads this if `next` is missing from the URL. */
export function setAuthNextCookie(destination: string): void {
  if (typeof document === 'undefined' || !destination.startsWith('/')) return;
  const secure = window.location.protocol === 'https:' ? '; Secure' : '';
  document.cookie = `${AUTH_NEXT_COOKIE}=${encodeURIComponent(destination)}; path=/; max-age=600; SameSite=Lax${secure}`;
}

/** Build post-login destination from login/signup URL search params. */
export function nextFromAuthSearchParams(searchParams: URLSearchParams): string {
  const explicit = searchParams.get('next');
  if (explicit?.startsWith('/')) return explicit;
  const redirect = searchParams.get('redirect');
  const plan = searchParams.get('plan');
  if (redirect === 'upgrade' && plan) {
    return `/upgrade?plan=${encodeURIComponent(plan)}`;
  }
  return '/dashboard';
}
