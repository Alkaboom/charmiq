'use client';

import type { SupabaseClient } from '@supabase/supabase-js';

import { isEmailNotConfirmedError } from '@/lib/auth-signup-core';

/** Register with a confirmed email, then establish a session. */
export async function registerAndSignIn(
  supabase: SupabaseClient,
  email: string,
  password: string,
): Promise<{ ok: true } | { ok: false; message: string }> {
  const res = await fetch('/api/auth/signup', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  });

  const data = (await res.json()) as { error?: string; ok?: boolean };
  if (!res.ok) {
    return { ok: false, message: data.error ?? 'Could not create account.' };
  }

  const { error: signInErr } = await supabase.auth.signInWithPassword({ email, password });
  if (signInErr) {
    return { ok: false, message: signInErr.message };
  }

  return { ok: true };
}

/** Password sign-in; auto-confirms legacy unverified accounts when Supabase blocks login. */
export async function signInWithPasswordAutoConfirm(
  supabase: SupabaseClient,
  email: string,
  password: string,
): Promise<{ error: Error | null }> {
  let { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error && isEmailNotConfirmedError(error.message)) {
    await fetch('/api/auth/confirm-email', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email }),
    });
    const retry = await supabase.auth.signInWithPassword({ email, password });
    error = retry.error;
  }
  return { error: error ? new Error(error.message) : null };
}
