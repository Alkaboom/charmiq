import 'server-only';

import type { User } from '@supabase/supabase-js';

import { isDuplicateAccountError } from '@/lib/auth-signup-core';
import { createAdminClient } from '@/lib/supabase/admin';

function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

/** Find auth user by email (admin API — paginated scan). */
export async function findAuthUserByEmail(email: string): Promise<User | null> {
  const admin = createAdminClient();
  const target = normalizeEmail(email);
  let page = 1;

  for (let i = 0; i < 10; i++) {
    const { data, error } = await admin.auth.admin.listUsers({ page, perPage: 1000 });
    if (error) throw error;
    const match = data.users.find((u) => u.email && normalizeEmail(u.email) === target);
    if (match) return match;
    if (data.users.length < 1000) break;
    page += 1;
  }

  return null;
}

/** Mark email confirmed so password sign-in works immediately. */
export async function confirmAuthUserEmail(userId: string): Promise<void> {
  const admin = createAdminClient();
  const { error } = await admin.auth.admin.updateUserById(userId, { email_confirm: true });
  if (error) throw error;
}

export type SignupResult =
  | { ok: true; created: boolean }
  | { ok: false; code: 'EXISTS' | 'INVALID'; message: string };

/** Create or revive a user with a confirmed email (no inbox verification). */
export async function registerConfirmedUser(email: string, password: string): Promise<SignupResult> {
  const normalized = normalizeEmail(email);
  if (!normalized || !normalized.includes('@')) {
    return { ok: false, code: 'INVALID', message: 'Enter a valid email address.' };
  }
  if (password.length < 8) {
    return { ok: false, code: 'INVALID', message: 'Password must be at least 8 characters.' };
  }

  const admin = createAdminClient();
  const existing = await findAuthUserByEmail(normalized);

  if (existing) {
    if (existing.email_confirmed_at) {
      return {
        ok: false,
        code: 'EXISTS',
        message: 'An account with this email already exists. Log in instead.',
      };
    }

    const { error: updateErr } = await admin.auth.admin.updateUserById(existing.id, {
      password,
      email_confirm: true,
    });
    if (updateErr) {
      throw updateErr;
    }
    return { ok: true, created: false };
  }

  const { error: createErr } = await admin.auth.admin.createUser({
    email: normalized,
    password,
    email_confirm: true,
  });
  if (createErr) {
    if (isDuplicateAccountError(createErr.message)) {
      return {
        ok: false,
        code: 'EXISTS',
        message: 'An account with this email already exists. Log in instead.',
      };
    }
    throw createErr;
  }

  return { ok: true, created: true };
}

/** Confirm an existing unverified account so the user can sign in. */
export async function confirmEmailForLogin(email: string): Promise<boolean> {
  const user = await findAuthUserByEmail(email);
  if (!user || user.email_confirmed_at) return Boolean(user?.email_confirmed_at);
  await confirmAuthUserEmail(user.id);
  return true;
}
