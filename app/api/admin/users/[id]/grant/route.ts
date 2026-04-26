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
    // Check if subscription row exists
    const { data: existing } = await admin
      .from('subscriptions')
      .select('id')
      .eq('user_id', targetId)
      .maybeSingle();

    if (existing) {
      // Update existing
      const { error: updErr } = await admin
        .from('subscriptions')
        .update({ plan, expires_at: expiresAt, updated_at: new Date().toISOString() })
        .eq('user_id', targetId);
      if (updErr) return NextResponse.json({ error: updErr.message }, { status: 500 });
    } else {
      // Insert new
      const { error: insErr } = await admin.from('subscriptions').insert({
        user_id: targetId,
        plan,
        expires_at: expiresAt,
        updated_at: new Date().toISOString(),
      });
      if (insErr) return NextResponse.json({ error: insErr.message }, { status: 500 });
    }

    return NextResponse.json({ ok: true, plan, expiresAt });
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : 'Failed to update subscription' },
      { status: 500 }
    );
  }
}
