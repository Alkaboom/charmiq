import { NextResponse } from 'next/server';

import { requireAdminApi } from '@/lib/admin-guard';
import { createAdminClient } from '@/lib/supabase/admin';

export const dynamic = 'force-dynamic';

type SubRow = {
  user_id: string;
  plan: string | null;
  product_plan: string | null;
  expires_at: string | null;
  stripe_customer_id: string | null;
  stripe_subscription_id: string | null;
  updated_at: string | null;
};

type UsageRow = { user_id: string; date: string; count: number | null };
type CharRow = { user_id: string };
type MsgRow = { user_id: string; created_at: string };

export type AdminUserRow = {
  id: string;
  email: string;
  createdAt: string;
  lastSignInAt: string | null;
  plan: string;
  productPlan: string | null;
  expiresAt: string | null;
  stripeCustomerId: string | null;
  stripeSubscriptionId: string | null;
  characterCount: number;
  promptsUsed7d: number;
  lastGenerationAt: string | null;
};

function localDate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export async function GET() {
  const guard = await requireAdminApi();
  if (guard instanceof NextResponse) return guard;

  const admin = createAdminClient();

  const userPages = [];
  for (let page = 1; page <= 20; page++) {
    const { data, error } = await admin.auth.admin.listUsers({ page, perPage: 1000 });
    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }
    if (!data.users.length) break;
    userPages.push(...data.users);
    if (data.users.length < 1000) break;
  }

  const userIds = userPages.map((u) => u.id);

  const [subsRes, charsRes, usageRes, lastMsgRes] = await Promise.all([
    admin.from('subscriptions').select('user_id, plan, product_plan, expires_at, stripe_customer_id, stripe_subscription_id, updated_at').in('user_id', userIds.length ? userIds : ['00000000-0000-0000-0000-000000000000']),
    admin.from('characters').select('user_id').in('user_id', userIds.length ? userIds : ['00000000-0000-0000-0000-000000000000']),
    admin.from('usage').select('user_id, date, count').gte('date', localDate(new Date(Date.now() - 6 * 24 * 60 * 60 * 1000))),
    admin.from('messages').select('user_id, created_at').in('user_id', userIds.length ? userIds : ['00000000-0000-0000-0000-000000000000']).order('created_at', { ascending: false }).limit(5000),
  ]);

  // Check for query errors and log them
  if (subsRes.error) console.error('[Admin Users] Subscriptions query error:', subsRes.error);
  if (charsRes.error) console.error('[Admin Users] Characters query error:', charsRes.error);
  if (usageRes.error) console.error('[Admin Users] Usage query error:', usageRes.error);
  if (lastMsgRes.error) console.error('[Admin Users] Messages query error:', lastMsgRes.error);

  const subsByUser = new Map<string, SubRow>();
  for (const s of (subsRes.data ?? []) as SubRow[]) subsByUser.set(s.user_id, s);

  const charCountByUser = new Map<string, number>();
  for (const c of (charsRes.data ?? []) as CharRow[]) {
    charCountByUser.set(c.user_id, (charCountByUser.get(c.user_id) ?? 0) + 1);
  }

  const usageByUser = new Map<string, number>();
  for (const u of (usageRes.data ?? []) as UsageRow[]) {
    usageByUser.set(u.user_id, (usageByUser.get(u.user_id) ?? 0) + (u.count ?? 0));
  }

  const lastMsgByUser = new Map<string, string>();
  for (const m of (lastMsgRes.data ?? []) as MsgRow[]) {
    if (!lastMsgByUser.has(m.user_id)) lastMsgByUser.set(m.user_id, m.created_at);
  }

  const rows: AdminUserRow[] = userPages.map((u) => {
    const sub = subsByUser.get(u.id);
    return {
      id: u.id,
      email: u.email ?? '(no email)',
      createdAt: u.created_at ?? '',
      lastSignInAt: u.last_sign_in_at ?? null,
      plan: sub?.plan ?? 'free',
      productPlan: sub?.product_plan ?? null,
      expiresAt: sub?.expires_at ?? null,
      stripeCustomerId: sub?.stripe_customer_id ?? null,
      stripeSubscriptionId: sub?.stripe_subscription_id ?? null,
      characterCount: charCountByUser.get(u.id) ?? 0,
      promptsUsed7d: usageByUser.get(u.id) ?? 0,
      lastGenerationAt: lastMsgByUser.get(u.id) ?? null,
    };
  });

  rows.sort((a, b) => (b.createdAt ?? '').localeCompare(a.createdAt ?? ''));

  return NextResponse.json({ users: rows });
}
