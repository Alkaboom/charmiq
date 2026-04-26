import { NextResponse } from 'next/server';

import { requireAdminApi } from '@/lib/admin-guard';
import { createAdminClient } from '@/lib/supabase/admin';

const ALLOWED_PLANS = new Set(['free', 'starter', 'pro', 'elite']);

type Body = {
  email: string;
  plan?: string;
};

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

  // Calculate expiry: 30 days for paid plans, null for free
  let expiresAt: string | null = null;
  if (plan !== 'free') {
    const d = new Date();
    d.setDate(d.getDate() + 30);
    expiresAt = d.toISOString();
  }

  const admin = createAdminClient();

  try {
    // Find user by email
    const { data: users, error: listErr } = await admin.auth.admin.listUsers();
    if (listErr) {
      return NextResponse.json({ error: listErr.message }, { status: 500 });
    }

    const user = users?.users.find((u) => u.email?.toLowerCase() === email);
    if (!user) {
      return NextResponse.json({ error: `User with email ${email} not found` }, { status: 404 });
    }

    // Simple upsert - let Supabase handle it without schema cache issues
    const { error } = await admin
      .from('subscriptions')
      .upsert({
        user_id: user.id,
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

    // Create notification
    try {
      await admin.from('notifications').insert({
        user_id: user.id,
        type: 'gifted_plan',
        title: `You've been gifted a ${plan === 'starter' ? 'week' : 'month'} of ${getPlanName(plan)}!`,
        message: `Admin granted you ${plan} plan. Enjoy! 🎉`,
        read: false,
        created_at: new Date().toISOString(),
      });
    } catch {
      // Notifications table might not exist yet
    }

    return NextResponse.json({ ok: true, email, userId: user.id, plan, expiresAt });
  } catch (e) {
    console.error('Grant by email error:', e);
    return NextResponse.json(
      { error: e instanceof Error ? e.message : 'Failed to grant subscription' },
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
