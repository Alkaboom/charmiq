import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';

import { AUTH_NEXT_COOKIE, resolvePostAuthDestination } from '@/lib/auth-next';

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get('code');

  if (code) {
    const cookieStore = cookies();
    const nextCookie = cookieStore.get(AUTH_NEXT_COOKIE)?.value ?? null;
    const dest = resolvePostAuthDestination(searchParams, nextCookie);
    const supabase = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL ?? 'https://placeholder.supabase.co',
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? 'placeholder-anon-key',
      {
        cookies: {
          getAll() {
            return cookieStore.getAll();
          },
          setAll(cookiesToSet: { name: string; value: string; options?: object }[]) {
            cookiesToSet.forEach(({ name, value, options }) => cookieStore.set(name, value, options));
          },
        },
      }
    );

    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) {
        return NextResponse.redirect(`${origin}/login`);
      }

      // Always redirect to the requested page or dashboard
      // Never force users to /upgrade — let them browse freely
      const response = NextResponse.redirect(`${origin}${dest.startsWith('/') ? dest : '/dashboard'}`);
      response.cookies.delete(AUTH_NEXT_COOKIE);
      return response;
    }
  }

  return NextResponse.redirect(`${origin}/login`);
}
