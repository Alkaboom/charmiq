import type { PostgrestError } from '@supabase/supabase-js';

import { LIMITS } from '@/constants/limits';
import type { PlanTier } from '@/constants/plans';
import { isAdminEmail } from '@/lib/auth-admin';
import { createClient } from '@/lib/supabase/server';

const FREE_DAILY_CAP = 0;
const TRIAL_WINDOW_TOTAL = 20;
const STARTER_WEEKLY_CAP = 60;
const WEEKLY_PRO_CAP = 300;

function localDateString(d: Date = new Date()): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function parseProductPlan(
  v: string | null | undefined,
): 'trial' | 'starter' | 'weekly' | 'monthly' | 'pro' | 'elite' | null {
  if (v === 'trial' || v === 'starter' || v === 'weekly' || v === 'monthly' || v === 'pro' || v === 'elite') return v;
  return null;
}

/** Sum prompt counts in usage for date in [start, end] (YYYY-MM-MM, local). */
async function sumUsageBetween(userId: string, start: string, end: string): Promise<number> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from('usage')
    .select('count')
    .eq('user_id', userId)
    .gte('date', start)
    .lte('date', end);

  if (error) {
    throw error;
  }
  return (data ?? []).reduce((acc, row) => acc + (Number((row as { count?: number }).count) || 0), 0);
}

/** Rolling 7-day sum including today (last 7 local calendar days). */
async function sumUsageRolling7Days(userId: string): Promise<number> {
  const end = new Date();
  const start = new Date();
  start.setDate(start.getDate() - 6);
  return sumUsageBetween(userId, localDateString(start), localDateString(end));
}

function trialWindowBounds(expiresAt: string): { start: string; end: string } {
  const exp = new Date(expiresAt);
  const start = new Date(exp.getTime() - 3 * 24 * 60 * 60 * 1000);
  return { start: localDateString(start), end: localDateString(exp) };
}

type SubFields = {
  plan: string | null;
  product_plan: string | null;
  expires_at: string | null;
  stripe_subscription_id: string | null;
  status: string | null;
};

async function fetchSubscriptionFields(userId: string): Promise<SubFields | null> {
  const supabase = createClient();
  const full = await supabase
    .from('subscriptions')
    .select('plan, product_plan, expires_at, stripe_subscription_id, status')
    .eq('user_id', userId)
    .maybeSingle();

  if (!full.error && full.data) {
    return full.data as SubFields;
  }
  if (!full.error && !full.data) {
    return null;
  }

  const base = await supabase
    .from('subscriptions')
    .select('plan, expires_at, stripe_subscription_id')
    .eq('user_id', userId)
    .maybeSingle();
  if (base.error) {
    throw base.error;
  }
  if (!base.data) {
    return null;
  }
  const b = base.data as { plan: string; expires_at: string | null; stripe_subscription_id: string | null };
  return {
    plan: b.plan,
    product_plan: null,
    expires_at: b.expires_at,
    stripe_subscription_id: b.stripe_subscription_id,
    status: null,
  };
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
  if (plan === 'starter' || plan === 'pro' || plan === 'elite') {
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
  /** True when subscriptions.status is active/trialing (or admin). */
  hasActiveSubscription?: boolean;
  /** True when email matches ADMIN_EMAIL — Elite + unlimited everywhere */
  isAdmin?: boolean;
  /** Number of character profiles the user currently has */
  characterCount?: number;
  /** null when plan has unlimited training slots */
  characterLimit?: number | null;
  /** Prompts/credits left on the current plan window (null = unlimited). */
  creditsRemaining?: number | null;
};

/** True when the user has no credits left (free tier always out). Admins never out. */
export function isOutOfCredits(usage: UsageCheckResult | null | undefined): boolean {
  if (!usage || usage.isAdmin) return false;
  if (usage.unlimited) return false;
  return !usage.allowed;
}

export function creditsRemainingFromUsage(usage: UsageCheckResult): number | null {
  if (usage.unlimited) return null;
  return Math.max((usage.dailyLimit ?? 0) - usage.usedToday, 0);
}

function logUsageCheckResult(result: UsageCheckResult): UsageCheckResult {
  console.log('Usage check result:', JSON.stringify(result));
  return result;
}

export async function checkDailyResponseUsage(userId: string, userEmail?: string | null): Promise<UsageCheckResult> {
  if (isAdminEmail(userEmail)) {
    return logUsageCheckResult({
      plan: 'elite',
      usedToday: 0,
      dailyLimit: null,
      unlimited: true,
      allowed: true,
      shouldShowPaywall: false,
      isAdmin: true,
    });
  }

  const sub = await fetchSubscriptionFields(userId);
  const dbPlan = (sub?.plan as PlanTier | undefined) ?? 'free';
  const hasStripeSub = Boolean(sub?.stripe_subscription_id);
  const expiresAt = sub?.expires_at ?? null;
  let product = parseProductPlan(sub?.product_plan);

  if (dbPlan === 'pro' && !hasStripeSub && expiresAt && !product) {
    product = 'trial';
  }

  if (dbPlan === 'pro' && !hasStripeSub && expiresAt && new Date() > new Date(expiresAt)) {
    const used = await getResponsesUsedToday(userId);
    const allowed = used < FREE_DAILY_CAP;
    return logUsageCheckResult({
      plan: 'free',
      usedToday: used,
      dailyLimit: FREE_DAILY_CAP,
      unlimited: false,
      allowed,
      shouldShowPaywall: !allowed,
    });
  }

  if (dbPlan === 'elite') {
    const used = await getResponsesUsedToday(userId);
    return logUsageCheckResult({
      plan: 'elite',
      usedToday: used,
      dailyLimit: null,
      unlimited: true,
      allowed: true,
      shouldShowPaywall: false,
    });
  }

  if (dbPlan === 'pro' && product === 'pro') {
    const used = await sumUsageRolling7Days(userId);
    const allowed = used < WEEKLY_PRO_CAP;
    return logUsageCheckResult({
      plan: 'pro',
      usedToday: used,
      dailyLimit: WEEKLY_PRO_CAP,
      unlimited: false,
      allowed,
      shouldShowPaywall: !allowed,
    });
  }

  if (dbPlan === 'starter' && product === 'trial' && expiresAt) {
    const { start, end } = trialWindowBounds(expiresAt);
    const used = await sumUsageBetween(userId, start, end);
    const allowed = used < TRIAL_WINDOW_TOTAL;
    return logUsageCheckResult({
      plan: 'starter',
      usedToday: used,
      dailyLimit: TRIAL_WINDOW_TOTAL,
      unlimited: false,
      allowed,
      shouldShowPaywall: !allowed,
    });
  }

  if (dbPlan === 'starter') {
    const used = await sumUsageRolling7Days(userId);
    const allowed = used < STARTER_WEEKLY_CAP;
    return logUsageCheckResult({
      plan: 'starter',
      usedToday: used,
      dailyLimit: STARTER_WEEKLY_CAP,
      unlimited: false,
      allowed,
      shouldShowPaywall: !allowed,
    });
  }

  if (dbPlan === 'pro' && product === 'weekly') {
    const used = await sumUsageRolling7Days(userId);
    const allowed = used < WEEKLY_PRO_CAP;
    return logUsageCheckResult({
      plan: 'pro',
      usedToday: used,
      dailyLimit: WEEKLY_PRO_CAP,
      unlimited: false,
      allowed,
      shouldShowPaywall: !allowed,
    });
  }

  if (dbPlan === 'pro' && product === 'starter') {
    const used = await sumUsageRolling7Days(userId);
    const allowed = used < STARTER_WEEKLY_CAP;
    return logUsageCheckResult({
      plan: 'pro',
      usedToday: used,
      dailyLimit: STARTER_WEEKLY_CAP,
      unlimited: false,
      allowed,
      shouldShowPaywall: !allowed,
    });
  }

  if (dbPlan === 'pro' && product === 'trial' && expiresAt) {
    const { start, end } = trialWindowBounds(expiresAt);
    const used = await sumUsageBetween(userId, start, end);
    const allowed = used < TRIAL_WINDOW_TOTAL;
    return logUsageCheckResult({
      plan: 'pro',
      usedToday: used,
      dailyLimit: TRIAL_WINDOW_TOTAL,
      unlimited: false,
      allowed,
      shouldShowPaywall: !allowed,
    });
  }

  if (dbPlan === 'free' || !sub) {
    const used = await getResponsesUsedToday(userId);
    const allowed = used < FREE_DAILY_CAP;
    return logUsageCheckResult({
      plan: 'free',
      usedToday: used,
      dailyLimit: FREE_DAILY_CAP,
      unlimited: false,
      allowed,
      shouldShowPaywall: !allowed,
    });
  }

  if (dbPlan === 'pro') {
    const used = await sumUsageRolling7Days(userId);
    const allowed = used < STARTER_WEEKLY_CAP;
    return logUsageCheckResult({
      plan: 'pro',
      usedToday: used,
      dailyLimit: STARTER_WEEKLY_CAP,
      unlimited: false,
      allowed,
      shouldShowPaywall: !allowed,
    });
  }

  const used = await getResponsesUsedToday(userId);
  const allowed = used < FREE_DAILY_CAP;
  return logUsageCheckResult({
    plan: 'free',
    usedToday: used,
    dailyLimit: FREE_DAILY_CAP,
    unlimited: false,
    allowed,
    shouldShowPaywall: !allowed,
  });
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
): Promise<{ allowed: boolean; plan: PlanTier; count: number; limit: number }> {
  // ADMIN ACCOUNT - bypass all limits
  if (isAdminEmail(userEmail)) {
    return { allowed: true, plan: 'elite', count: 0, limit: Infinity };
  }

  const sub = await fetchSubscriptionFields(userId);
  const product = parseProductPlan(sub?.product_plan);
  const plan = await getSubscriptionPlan(userId, userEmail);
  const n = await countCharactersForUser(userId);
  
  // Trial users (product_plan === 'trial') get max 1 character
  if (product === 'trial') {
    return { allowed: n < 1, plan, count: n, limit: 1 };
  }
  
  const max = LIMITS[plan].maxCharacters;
  
  if (!Number.isFinite(max)) {
    return { allowed: true, plan, count: n, limit: Infinity };
  }
  
  return { allowed: n < max, plan, count: n, limit: max };
}
