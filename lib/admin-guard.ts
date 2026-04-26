import 'server-only';
import { NextResponse } from 'next/server';

import { isAdminEmail } from '@/lib/auth-admin';
import { createClient } from '@/lib/supabase/server';

/**
 * Server-side guard for admin-only API routes.
 * Returns null when the caller is the admin (proceed); otherwise returns a
 * NextResponse you should immediately return.
 */
export async function requireAdminApi(): Promise<{ userId: string; email: string } | NextResponse> {
  const supabase = createClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  if (!isAdminEmail(user.email)) {
    return NextResponse.json({ error: 'Forbidden — admin only' }, { status: 403 });
  }
  return { userId: user.id, email: user.email ?? '' };
}

/**
 * Server-side guard for admin-only pages.
 * Returns null when the caller is the admin; otherwise a redirect URL string.
 */
export async function isCurrentUserAdmin(): Promise<boolean> {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  return Boolean(user?.email && isAdminEmail(user.email));
}
