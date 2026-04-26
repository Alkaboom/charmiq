import { NextResponse } from 'next/server';

import { requireAdminApi } from '@/lib/admin-guard';
import { createAdminClient } from '@/lib/supabase/admin';

const ALLOWED_PLANS = new Set(['free', 'starter', 'pro', 'elite']);

type Body = {
  plan?: string;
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

  // Calculate expiry: 30 days for paid plans, null for free
  let expiresAt: string | null = null;
  if (plan !== 'free') {
    const d = new Date();
    d.setDate(d.getDate() + 30);
    expiresAt = d.toISOString();
  }

  const admin = createAdminClient();

  try {
    // Simple update: just change the plan column only
    // Let Supabase handle the rest without schema complexity
    const { error } = await admin
      .from('subscriptions')
      .upsert({
        user_id: targetId,
        plan,
        expires_at: expiresAt,
        updated_at: new Date().toISOString(),
      }, {
        onConflict: 'user_id',
      });

    if (error) {
      console.error('Upsert error:', error);
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    // Create a notification for the user
    try {
      await admin.from('notifications').insert({
        user_id: targetId,
        type: 'gifted_plan',
        title: `You've been gifted a ${plan === 'starter' ? 'week' : 'month'} of ${getPlanName(plan)}!`,
        message: `Admin granted you ${plan} plan. Enjoy! 🎉`,
        read: false,
        created_at: new Date().toISOString(),
      });
    } catch {
      // Notifications table might not exist, that's ok - don't fail the grant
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

function getPlanName(plan: string): string {
  const names: Record<string, string> = {
    free: 'Free',
    starter: 'Starter',
    pro: 'Pro',
    elite: 'Elite',
  };
  return names[plan] || plan;
}

