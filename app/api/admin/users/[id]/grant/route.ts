import { NextResponse } from 'next/server';

import { requireAdminApi } from '@/lib/admin-guard';
import { createAdminClient } from '@/lib/supabase/admin';

const ALLOWED_PLANS = new Set(['free', 'starter', 'pro', 'elite']);
const ALLOWED_PRODUCTS = new Set(['trial', 'starter', 'weekly', 'monthly', 'pro', 'elite']);

type Body = {
  plan?: string;
  productPlan?: string | null;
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

  try {
    // Use raw SQL to bypass Supabase schema cache issues
    const { error } = await admin.rpc('set_user_subscription', {
      p_user_id: targetId,
      p_plan: plan,
      p_product_plan: productPlan,
      p_expires_at: expiresAt,
    });

    if (error) {
      // If RPC doesn't exist, fall back to direct insert/update
      const { data: existing } = await admin
        .from('subscriptions')
        .select('id')
        .eq('user_id', targetId)
        .maybeSingle();

      const payload = {
        user_id: targetId,
        plan,
        product_plan: productPlan,
        expires_at: expiresAt,
        updated_at: new Date().toISOString(),
      };

      if (existing) {
        const { error: updErr } = await admin.from('subscriptions').update(payload).eq('user_id', targetId);
        if (updErr) return NextResponse.json({ error: updErr.message }, { status: 500 });
      } else {
        const { error: insErr } = await admin.from('subscriptions').insert(payload);
        if (insErr) return NextResponse.json({ error: insErr.message }, { status: 500 });
      }
    }

    return NextResponse.json({ ok: true, plan, productPlan, expiresAt });
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : 'Unknown error' }, { status: 500 });
  }
}
