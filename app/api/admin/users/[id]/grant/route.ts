import { NextResponse } from 'next/server';

import { requireAdminApi } from '@/lib/admin-guard';
import { createAdminClient } from '@/lib/supabase/admin';

const ALLOWED_PLANS = new Set(['free', 'starter', 'pro', 'elite']);
const ALLOWED_PRODUCTS = new Set(['trial', 'starter', 'weekly', 'monthly', 'pro', 'elite']);

type Body = {
  plan?: string;
  productPlan?: string | null;
  /** ISO timestamp; default = +30 days from now when granting paid plan */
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

  const productPlan =
    body.productPlan === null || body.productPlan === undefined
      ? null
      : String(body.productPlan).trim().toLowerCase();
  if (productPlan && !ALLOWED_PRODUCTS.has(productPlan)) {
    return NextResponse.json({ error: 'invalid productPlan' }, { status: 400 });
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

  const { data: existing, error: selErr } = await admin
    .from('subscriptions')
    .select('id')
    .eq('user_id', targetId)
    .maybeSingle();

  if (selErr) {
    return NextResponse.json({ error: selErr.message }, { status: 500 });
  }

  const payload = {
    user_id: targetId,
    plan,
    product_plan: productPlan,
    expires_at: expiresAt,
    updated_at: new Date().toISOString(),
  };

  if (existing) {
    const { error } = await admin.from('subscriptions').update(payload).eq('user_id', targetId);
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  } else {
    const { error } = await admin.from('subscriptions').insert(payload);
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ ok: true, plan, productPlan, expiresAt });
}
