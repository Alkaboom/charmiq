import { NextResponse } from 'next/server';

import { requireAdminApi } from '@/lib/admin-guard';
import { createAdminClient } from '@/lib/supabase/admin';

const ALLOWED_PLANS = new Set(['free', 'starter', 'pro', 'elite']);
const ALLOWED_PRODUCTS = new Set(['trial', 'starter', 'weekly', 'monthly', 'pro', 'elite']);

type Body = {
  email: string;
  plan?: string;
  productPlan?: string | null;
  expiresAt?: string | null;
};

/**
 * Admin endpoint to grant a subscription by email.
 * Finds the user by email, then updates/creates their subscription.
 */
export async function POST(req: Request) {
  const guard = await requireAdminApi();
  if (guard instanceof NextResponse) return guard;

  let body: Body;
  try {
    body = (await req.json()) as Body;
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 });
  }

  const email = String(body.email ?? '').trim().toLowerCase();
  if (!email) {
    return NextResponse.json({ error: 'email is required' }, { status: 400 });
  }

  const plan = String(body.plan ?? 'pro').trim().toLowerCase();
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

  // Find user by email
  const { data: users, error: listErr } = await admin.auth.admin.listUsers();
  if (listErr) {
    return NextResponse.json({ error: listErr.message }, { status: 500 });
  }

  const user = users?.users.find((u) => u.email?.toLowerCase() === email);
  if (!user) {
    return NextResponse.json({ error: `User with email ${email} not found` }, { status: 404 });
  }

  try {
    // Try RPC first (if it exists)
    await admin.rpc('set_user_subscription', {
      p_user_id: user.id,
      p_plan: plan,
      p_product_plan: productPlan,
      p_expires_at: expiresAt,
    });
  } catch {
    // Fallback: update/create subscription directly
    const { data: existing } = await admin
      .from('subscriptions')
      .select('id')
      .eq('user_id', user.id)
      .maybeSingle();

    const payload = {
      user_id: user.id,
      plan,
      product_plan: productPlan,
      expires_at: expiresAt,
      updated_at: new Date().toISOString(),
    };

    if (existing) {
      const { error } = await admin.from('subscriptions').update(payload).eq('user_id', user.id);
      if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    } else {
      const { error } = await admin.from('subscriptions').insert(payload);
      if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    }
  }

  return NextResponse.json({ ok: true, email, userId: user.id, plan, productPlan, expiresAt });
}

