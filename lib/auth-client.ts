import type { SupabaseClient } from '@supabase/supabase-js';

/**
 * Full-page redirect after sign-in so middleware receives session cookies on the first request.
 * Client-side router.replace() can fire before the browser commits Set-Cookie from Supabase.
 */
export async function redirectAfterSignIn(
  supabase: SupabaseClient,
  destination: string,
): Promise<boolean> {
  let session = (await supabase.auth.getSession()).data.session;

  if (!session) {
    await new Promise((resolve) => setTimeout(resolve, 100));
    session = (await supabase.auth.getSession()).data.session;
  }

  if (!session) return false;

  window.location.assign(destination);
  return true;
}
