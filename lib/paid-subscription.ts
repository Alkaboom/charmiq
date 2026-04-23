import 'server-only';

import type { SupabaseClient } from '@supabase/supabase-js';
import { redirect } from 'next/navigation';

import { isAdminEmail } from '@/lib/auth-admin';
import { createClient } from '@/lib/supabase/server';

import { isActivePaidStatus } from '@/lib/paid-subscription-core';

/**
 * App access requires subscriptions.status in ('active' | 'trialing') or admin email.
 */
export async function userHasActivePaidAccess(
  supabase: SupabaseClient,
  userId: string,
  email: string | undefined,
): Promise<boolean> {
  if (isAdminEmail(email)) return true;
  const { data } = await supabase
    .from('subscriptions')
    .select('status')
    .eq('user_id', userId)
    .maybeSingle();
  if (!data) return false;
  return isActivePaidStatus(data.status);
}

/**
 * Server Components / RSC: redirect unauthenticated to login, unpaid to /upgrade.
 * Admin (ADMIN_EMAIL) bypasses the subscription check.
 */
export async function requirePaidSubscription(opts: { loginNext: string }): Promise<void> {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    redirect(`/login?next=${encodeURIComponent(opts.loginNext)}`);
  }
  if (await userHasActivePaidAccess(supabase, user.id, user.email)) {
    return;
  }
  redirect('/upgrade');
}
