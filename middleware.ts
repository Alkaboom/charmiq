import { createServerClient } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';

import { ANALYTICS_VISITOR_COOKIE, createAnalyticsVisitorId } from '@/lib/analytics-visitor';

/**
 * These routes need a session. `/upgrade` is excluded so visitors can read pricing
 * and CTA (checkout still requires login in the client).
 */
const AUTH_PATH_PREFIXES = [
  '/dashboard',
  '/create',
  '/chat',
  '/chats',
  '/avatars',
  '/settings',
  '/paraphrase',
  '/deep-read',
  '/pickup',
  '/welcome',
  '/tools',
  '/profile',
  '/admin',
];

function pathRequiresAuth(pathname: string): boolean {
  return AUTH_PATH_PREFIXES.some((p) => pathname === p || pathname.startsWith(`${p}/`));
}


function postAuthDestinationFromRequest(request: NextRequest): string {
  const explicitNext = request.nextUrl.searchParams.get('next');
  if (explicitNext?.startsWith('/')) return explicitNext;

  const redirect = request.nextUrl.searchParams.get('redirect');
  const plan = request.nextUrl.searchParams.get('plan');
  if (redirect === 'upgrade' && plan) {
    return `/upgrade?plan=${encodeURIComponent(plan)}`;
  }

  return '/dashboard';
}

export async function middleware(request: NextRequest) {
  const path = request.nextUrl.pathname;

  const requestHeaders = new Headers(request.headers);
  requestHeaders.set('x-pathname', path);

  if (path === '/subscribe' || path.startsWith('/subscribe/')) {
    const url = request.nextUrl.clone();
    url.pathname = '/upgrade';
    return NextResponse.redirect(url);
  }

  let supabaseResponse = NextResponse.next({
    request: { headers: requestHeaders },
  });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL ?? 'https://placeholder.supabase.co',
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? 'placeholder-anon-key',
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet: { name: string; value: string; options?: object }[]) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
          supabaseResponse = NextResponse.next({
            request: { headers: requestHeaders },
          });
          cookiesToSet.forEach(({ name, value, options }) => supabaseResponse.cookies.set(name, value, options));
        },
      },
    },
  );

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const existingVisitorId = request.cookies.get(ANALYTICS_VISITOR_COOKIE)?.value;
  const visitorId = existingVisitorId ?? createAnalyticsVisitorId();
  if (!existingVisitorId) {
    supabaseResponse.cookies.set(ANALYTICS_VISITOR_COOKIE, visitorId, {
      maxAge: 60 * 60 * 24 * 365,
      path: '/',
      sameSite: 'lax',
    });
  }
  request.cookies.set(ANALYTICS_VISITOR_COOKIE, visitorId);

  if (path.startsWith('/api')) {
    return supabaseResponse;
  }

  /** OAuth sometimes lands on `/` or `/login` with `?code=` — forward to the callback route. */
  const oauthCode = request.nextUrl.searchParams.get('code');
  if (oauthCode && path !== '/auth/callback') {
    const url = request.nextUrl.clone();
    url.pathname = '/auth/callback';
    return NextResponse.redirect(url);
  }

  if (path === '/auth/callback') {
    return supabaseResponse;
  }

  /** Public routes — no login required (home redirects to onboarding in app/page.tsx). */
  if (
    path === '/' ||
    path === '/onboarding' ||
    path.startsWith('/onboarding/')
  ) {
    return supabaseResponse;
  }

  /** /upgrade is always accessible (logged in or not). */
  if (path === '/upgrade' || path.startsWith('/upgrade/')) {
    return supabaseResponse;
  }

  const isAuthPage = path === '/login' || path === '/signup';
  const needsAuth = pathRequiresAuth(path);

  if (needsAuth && !user) {
    const url = request.nextUrl.clone();
    url.pathname = '/login';
    url.searchParams.set('next', path);
    return NextResponse.redirect(url);
  }


  if (isAuthPage && user) {
    const dest = postAuthDestinationFromRequest(request);
    return NextResponse.redirect(new URL(dest, request.url));
  }

  return supabaseResponse;
}

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
};
