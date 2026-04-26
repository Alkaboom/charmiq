import { NextResponse } from 'next/server';

import { requireAdminApi } from '@/lib/admin-guard';
import { createAdminClient } from '@/lib/supabase/admin';

const ALLOWED_PLANS = new Set(['free', 'starter', 'pro', 'elite']);
const ALLOWED_DURATIONS = new Set(['1week', '2weeks', '3weeks', '1month']);

type Body = {
  email: string;
  plan?: string;
  duration?: string;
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

  const duration = String(body.duration ?? '1month').trim().toLowerCase();
  if (!ALLOWED_DURATIONS.has(duration)) {
    return NextResponse.json({ error: 'duration must be 1week|2weeks|3weeks|1month' }, { status: 400 });
  }

  // Calculate expiry based on duration
  let expiresAt: string | null = null;
  if (plan !== 'free') {
    const d = new Date();
    switch (duration) {
      case '1week':
        d.setDate(d.getDate() + 7);
        break;
      case '2weeks':
        d.setDate(d.getDate() + 14);
        break;
      case '3weeks':
        d.setDate(d.getDate() + 21);
        break;
      case '1month':
      default:
        d.setDate(d.getDate() + 30);
        break;
    }
    expiresAt = d.toISOString();
  }

  const admin = createAdminClient();

  try {
    // Find user by email - iterate through all pages
    let user = null;
    let page = 1;
    const perPage = 1000;
    
    while (!user) {
      const { data: users, error: listErr } = await admin.auth.admin.listUsers({
        page,
        perPage,
      });
      
      if (listErr) {
        return NextResponse.json({ error: listErr.message }, { status: 500 });
      }
      
      if (!users || users.users.length === 0) {
        break;
      }
      
      user = users.users.find((u) => u.email?.toLowerCase() === email);
      if (!user && users.users.length < perPage) {
        // Last page reached, user not found
        break;
      }
      
      page++;
    }

    if (!user) {
      return NextResponse.json({ error: `User with email ${email} not found` }, { status: 404 });
    }

    // Use PostgreSQL function to bypass schema cache completely
    const { data, error: rpcError } = await admin.rpc('grant_user_subscription', {
      p_user_id: user.id,
      p_plan: plan,
      p_expires_at: expiresAt,
    });

    if (rpcError) {
      console.error('RPC error:', rpcError);
      return NextResponse.json({ error: `Failed to grant subscription: ${rpcError.message}` }, { status: 500 });
    }

    console.log('Grant success:', data);

    // Create notification
    const durationText = duration === '1week' ? '1 week' : duration === '2weeks' ? '2 weeks' : duration === '3weeks' ? '3 weeks' : '1 month';
    try {
      await admin.from('notifications').insert({
        user_id: user.id,
        type: 'gifted_plan',
        title: `You've been gifted ${durationText} of ${getPlanName(plan)}!`,
        message: `Admin granted you ${plan} plan for ${durationText}. Enjoy! 🎉`,
        read: false,
        created_at: new Date().toISOString(),
      });
    } catch (notifError) {
      console.error('Notification insert error:', notifError);
      // Don't fail the grant if notifications fail
    }

    return NextResponse.json({ ok: true, email, userId: user.id, plan, expiresAt, duration });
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
