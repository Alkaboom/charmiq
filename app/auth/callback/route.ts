import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';

import { AUTH_NEXT_COOKIE } from '@/lib/auth-next';
import { userHasActivePaidAccess } from '@/lib/paid-subscription';

function redirectBaseUrl(request: Request): string {
  const { origin } = new URL(request.url);
  const forwardedHost = request.headers.get('x-forwarded-host');
  const isLocal = process.env.NODE_ENV === 'development';
  if (!isLocal && forwardedHost) {
    return `https://${forwardedHost}`;
  }
  return origin;
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const code = searchParams.get('code');
  const base = redirectBaseUrl(request);

  if (!code) {
    return NextResponse.redirect(`${base}/login`);
  }

  const cookieStore = cookies();

  // Attach session cookies to THIS response — required or the browser never stays logged in.
  let response = NextResponse.redirect(`${base}/dashboard`);

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL ?? 'https://placeholder.supabase.co',
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? 'placeholder-anon-key',
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet: { name: string; value: string; options?: object }[]) {
          cookiesToSet.forEach(({ name, value, options }) => {
            cookieStore.set(name, value, options);
            response.cookies.set(name, value, options);
          });
        },
      },
    },
  );

  const { error } = await supabase.auth.exchangeCodeForSession(code);
  if (error) {
    console.error('[auth/callback] exchangeCodeForSession failed:', error.message);
    return NextResponse.redirect(`${base}/login?error=auth_callback`);
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.redirect(`${base}/login?error=no_user`);
  }

  const hasActive = await userHasActivePaidAccess(supabase, user.id, user.email ?? undefined);

  const authNextRaw = cookieStore.get(AUTH_NEXT_COOKIE)?.value;
  let onboardingReturn: string | null = null;
  if (authNextRaw) {
    try {
      const decoded = decodeURIComponent(authNextRaw);
      if (decoded.startsWith('/onboarding')) onboardingReturn = decoded;
    } catch {
      /* ignore malformed cookie */
    }
  }

  const queryNext = searchParams.get('next');
  if (!onboardingReturn && queryNext?.startsWith('/onboarding')) {
    onboardingReturn = queryNext;
  }

  const finalDestination = onboardingReturn ?? (hasActive ? '/dashboard' : '/upgrade');

  const redirectResponse = NextResponse.redirect(`${base}${finalDestination}`);
  response.cookies.getAll().forEach((cookie) => {
    redirectResponse.cookies.set(cookie);
  });
  redirectResponse.cookies.delete(AUTH_NEXT_COOKIE);
  return redirectResponse;
}
