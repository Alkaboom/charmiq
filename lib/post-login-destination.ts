import type { SupabaseClient } from '@supabase/supabase-js';

import { isActivePaidStatus } from '@/lib/paid-subscription-core';

/** After sign-in: active/trialing subscription → dashboard, otherwise pick a plan. */
export async function resolvePostLoginPath(
  supabase: SupabaseClient,
  userId: string,
): Promise<'/dashboard' | '/upgrade'> {
  const { data } = await supabase
    .from('subscriptions')
    .select('status')
    .eq('user_id', userId)
    .maybeSingle();

  if (data && isActivePaidStatus(data.status)) {
    return '/dashboard';
  }
  return '/upgrade';
}
