import { NextResponse } from 'next/server';

import { RELATIONSHIP_TAGS } from '@/constants/tags';
import { formatSupabaseError } from '@/lib/supabase/errors';
import { createClient } from '@/lib/supabase/server';
import { trackAiPaywall, trackAiSuccess } from '@/lib/analytics';
import { checkDailyResponseUsage, canCreateCharacter, ensureSubscriptionRow, incrementResponseUsage } from '@/lib/usage';

export async function POST(request: Request) {
  const supabase = createClient();

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError) {
    return NextResponse.json(
      {
        error: authError.message,
        code: 'AUTH',
        details: 'Could not read your session. Try signing out and back in.',
      },
      { status: 401 }
    );
  }

  if (!user) {
    return NextResponse.json(
      {
        error: 'Not signed in',
        code: 'UNAUTHORIZED',
        details: 'No authenticated user. Sign in and try again.',
      },
      { status: 401 }
    );
  }

  const { error: subErr } = await ensureSubscriptionRow(user.id);
  if (subErr) {
    const f = formatSupabaseError(subErr);
    return NextResponse.json(
      {
        error: f.message,
        code: 'SUBSCRIPTIONS',
        details: f.details,
        hint: f.hint,
        supabaseCode: f.code,
      },
      { status: 500 }
    );
  }

  try {
    const usage = await checkDailyResponseUsage(user.id, user.email);
    if (!usage.allowed) {
      return NextResponse.json(
        {
          error: usage.plan === 'free' ? 'Subscribe to create a profile.' : 'No prompts remaining.',
          code: 'PAYWALL',
          usage,
        },
        { status: 402 },
      );
    }

    // ADMIN ACCOUNT - bypass all limits
    const { allowed, plan, count, limit } = await canCreateCharacter(user.id, user.email);
    if (!allowed) {
      return NextResponse.json(
        { 
          error: 'Character limit reached for your plan', 
          code: 'LIMIT',
          plan,
          count,
          limit
        },
        { status: 403 }
      );
    }
  } catch (e) {
    const f = formatSupabaseError(e);
    return NextResponse.json(
      {
        error: f.message,
        code: 'PLAN_CHECK',
        details: f.details,
        hint: f.hint,
        supabaseCode: f.code,
      },
      { status: 500 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body', code: 'BAD_REQUEST' }, { status: 400 });
  }

  const b = body as {
    name?: string;
    platform?: string;
    context?: string;
    tags?: string[];
  };

  const name = String(b.name ?? '').trim();
  const platform = String(b.platform ?? '').trim();
  const context = String(b.context ?? '').trim();
  const tags = (b.tags ?? []).filter((t): t is (typeof RELATIONSHIP_TAGS)[number] =>
    (RELATIONSHIP_TAGS as readonly string[]).includes(String(t))
  );

  if (!name || !platform) {
    return NextResponse.json({ error: 'Name and platform are required', code: 'VALIDATION' }, { status: 400 });
  }

  const { data, error } = await supabase
    .from('characters')
    .insert({
      user_id: user.id,
      name,
      platform,
      context,
      tags,
      personality_notes: '',
      selected_avatar: 'riz',
      is_trained: false,
    })
    .select('id')
    .single();

  if (error) {
    const f = formatSupabaseError(error);
    return NextResponse.json(
      {
        error: f.message,
        code: 'INSERT_CHARACTER',
        details: f.details,
        hint: f.hint,
        supabaseCode: f.code,
      },
      { status: 500 }
    );
  }

  if (!data?.id) {
    return NextResponse.json(
      { error: 'Insert succeeded but no id returned', code: 'EMPTY_RESULT' },
      { status: 500 }
    );
  }

  await incrementResponseUsage(user.id, user.email);
  await trackAiSuccess(user.id, 'characters');

  return NextResponse.json({ id: data.id });
}
