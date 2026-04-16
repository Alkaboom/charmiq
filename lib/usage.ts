import type { PostgrestError } from '@supabase/supabase-js';

import { LIMITS } from '@/constants/limits';
import type { PlanTier } from '@/constants/plans';
import { isAdminEmail } from '@/lib/auth-admin';
import { createClient } from '@/lib/supabase/server';

function localDateString(d: Date = new Date()): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export async function getSubscriptionPlan(userId: string, userEmail?: string | null): Promise<PlanTier> {
  // ADMIN ACCOUNT - bypass all limits
  if (isAdminEmail(userEmail)) {
    return 'elite';
  }

  const supabase = createClient();
  const { data, error } = await supabase
    .from('subscriptions')
    .select('plan')
    .eq('user_id', userId)
    .maybeSingle();

  if (error) {
    throw error;
  }
  const plan = data?.plan as PlanTier | undefined;
  if (plan === 'pro' || plan === 'elite') {
    return plan;
  }
  return 'free';
}

/** Ensure a subscriptions row exists for new users. */
export async function ensureSubscriptionRow(userId: string): Promise<{ error: PostgrestError | null }> {
  const supabase = createClient();
  const { data: existing, error: fetchError } = await supabase
    .from('subscriptions')
    .select('id')
    .eq('user_id', userId)
    .maybeSingle();

  if (fetchError) {
    return { error: fetchError };
  }
  if (existing) {
    return { error: null };
  }

  const { error: insertError } = await supabase
    .from('subscriptions')
    .insert({ user_id: userId, plan: 'free' });

  if (insertError) {
    return { error: insertError };
  }
  return { error: null };
}

export async function getResponsesUsedToday(userId: string): Promise<number> {
  const today = localDateString();
  const supabase = createClient();
  const { data, error } = await supabase
    .from('usage')
    .select('count')
    .eq('user_id', userId)
    .eq('date', today)
    .maybeSingle();

  if (error) {
    throw error;
  }
  return data?.count ?? 0;
}

export async function incrementResponseUsage(userId: string, userEmail?: string | null): Promise<number> {
  // ADMIN ACCOUNT - bypass all limits
  if (isAdminEmail(userEmail)) {
    return getResponsesUsedToday(userId);
  }

  const today = localDateString();
  const supabase = createClient();

  const { data: existing, error: fetchError } = await supabase
    .from('usage')
    .select('id, count')
    .eq('user_id', userId)
    .eq('date', today)
    .maybeSingle();

  if (fetchError) {
    throw fetchError;
  }

  if (existing) {
    const next = (existing.count ?? 0) + 1;
    const { error: updError } = await supabase.from('usage').update({ count: next }).eq('id', existing.id);

    if (updError) {
      throw updError;
    }
    return next;
  }

  const { data: inserted, error: insError } = await supabase
    .from('usage')
    .insert({
      user_id: userId,
      date: today,
      count: 1,
    })
    .select('count')
    .single();

  if (insError) {
    throw insError;
  }
  return inserted.count ?? 1;
}

export type UsageCheckResult = {
  plan: PlanTier;
  usedToday: number;
  /** null when plan has unlimited daily responses */
  dailyLimit: number | null;
  unlimited: boolean;
  allowed: boolean;
  shouldShowPaywall: boolean;
  /** True when email matches ADMIN_EMAIL — Elite + unlimited everywhere */
  isAdmin?: boolean;
  /** Number of character profiles the user currently has */
  characterCount?: number;
  /** null when plan has unlimited training slots */
  characterLimit?: number | null;
};

export async function checkDailyResponseUsage(userId: string, userEmail?: string | null): Promise<UsageCheckResult> {
  // ADMIN ACCOUNT - bypass all limits
  if (isAdminEmail(userEmail)) {
    return {
      plan: 'elite',
      usedToday: 0,
      dailyLimit: null,
      unlimited: true,
      allowed: true,
      shouldShowPaywall: false,
      isAdmin: true,
    };
  }

  const plan = await getSubscriptionPlan(userId, userEmail);
  const rawLimit = LIMITS[plan].responsesPerDay;

  if (!Number.isFinite(rawLimit)) {
    const usedToday = await getResponsesUsedToday(userId);
    return {
      plan,
      usedToday,
      dailyLimit: null,
      unlimited: true,
      allowed: true,
      shouldShowPaywall: false,
    };
  }

  const usedToday = await getResponsesUsedToday(userId);
  const allowed = usedToday < rawLimit;
  return {
    plan,
    usedToday,
    dailyLimit: rawLimit,
    unlimited: false,
    allowed,
    shouldShowPaywall: !allowed,
  };
}

export async function countCharactersForUser(userId: string): Promise<number> {
  const supabase = createClient();
  const { count, error } = await supabase
    .from('characters')
    .select('*', { count: 'exact', head: true })
    .eq('user_id', userId);

  if (error) {
    throw error;
  }
  return count ?? 0;
}

export async function canCreateCharacter(
  userId: string,
  userEmail?: string | null
): Promise<{ allowed: boolean; plan: PlanTier }> {
  // ADMIN ACCOUNT - bypass all limits
  if (isAdminEmail(userEmail)) {
    return { allowed: true, plan: 'elite' };
  }

  const plan = await getSubscriptionPlan(userId, userEmail);
  const max = LIMITS[plan].maxCharacters;
  if (!Number.isFinite(max)) {
    return { allowed: true, plan };
  }
  const n = await countCharactersForUser(userId);
  return { allowed: n < max, plan };
}
