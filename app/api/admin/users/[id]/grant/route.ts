import { NextResponse } from 'next/server';

import { requireAdminApi } from '@/lib/admin-guard';
import { createAdminClient } from '@/lib/supabase/admin';

const ALLOWED_PLANS = new Set(['free', 'starter', 'pro', 'elite']);

type Body = {
  plan?: string;
  expiresAt?: string | null;
};

export async function POST(req: Request, { params }: { params: { id: string } }) {
  const guard = await requireAdminApi();
  if (guard instanceof NextResponse) return guard;

  const targetId = params.id;
  if (!targetId) {
    return NextResponse.json({ error: 'Missing user id' }, { status: 400 });
  }

  let body: Body;
  try {
    body = (await req.json()) as Body;
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 });
  }

  const plan = String(body.plan ?? '').trim().toLowerCase();
  if (!ALLOWED_PLANS.has(plan)) {
    return NextResponse.json({ error: 'plan must be free|starter|pro|elite' }, { status: 400 });
  }

  let expiresAt: string | null = body.expiresAt ?? null;
  if (plan !== 'free' && !expiresAt) {
    const d = new Date();
    d.setDate(d.getDate() + 30);
    expiresAt = d.toISOString();
  }
  if (plan === 'free') {
    expiresAt = null;
  }

  const admin = createAdminClient();

  try {
    // Use the stored function to bypass schema cache issues entirely
    const { data, error } = await admin.rpc('upsert_user_subscription', {
      p_user_id: targetId,
      p_plan: plan,
      p_expires_at: expiresAt,
    });

    if (error) {
      console.error('RPC error:', error);
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    if (data?.error) {
      return NextResponse.json({ error: data.error }, { status: 400 });
    }

    return NextResponse.json({ ok: true, plan, expiresAt });
  } catch (e) {
    console.error('Grant error:', e);
    return NextResponse.json(
      { error: e instanceof Error ? e.message : 'Failed to update subscription' },
      { status: 500 }
    );
  }
}
