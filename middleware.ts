import { createServerClient } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';

import { hasSubscriptionHistoryForFullAppAccess } from '@/lib/paid-subscription-core';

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
  '/pickup',
  '/welcome',
  '/subscribe',
  '/tools',
  '/profile',
];

function pathRequiresAuth(pathname: string): boolean {
  return AUTH_PATH_PREFIXES.some((p) => pathname === p || pathname.startsWith(`${p}/`));
}

function isAdminEmailInMiddleware(userEmail: string | undefined): boolean {
  const admin = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  if (!admin || !userEmail) return false;
  return userEmail.trim().toLowerCase() === admin;
}

export async function middleware(request: NextRequest) {
  let supabaseResponse = NextResponse.next({
    request,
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
            request,
          });
          cookiesToSet.forEach(({ name, value, options }) => supabaseResponse.cookies.set(name, value, options));
        },
      },
    }
  );

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const path = request.nextUrl.pathname;

  if (path.startsWith('/api')) {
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

  if (user && needsAuth && !isAdminEmailInMiddleware(user.email)) {
    const { data: sub } = await supabase
      .from('subscriptions')
      .select('status, plan, stripe_customer_id, stripe_subscription_id')
      .eq('user_id', user.id)
      .maybeSingle();
    if (!hasSubscriptionHistoryForFullAppAccess(sub)) {
      const u = request.nextUrl.clone();
      u.pathname = '/upgrade';
      u.search = '';
      return NextResponse.redirect(u);
    }
  }

  if (isAuthPage && user) {
    const url = request.nextUrl.clone();
    url.pathname = '/dashboard';
    return NextResponse.redirect(url);
  }

  return supabaseResponse;
}

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
};
