import { NextResponse } from 'next/server';

import { LIMITS } from '@/constants/limits';
import { createClient } from '@/lib/supabase/server';
import {
  checkDailyResponseUsage,
  countCharactersForUser,
  ensureSubscriptionRow,
} from '@/lib/usage';

export async function GET() {
  const supabase = createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { error: subErr } = await ensureSubscriptionRow(user.id);
  if (subErr) {
    return NextResponse.json(
      {
        error: subErr.message,
        code: 'SUBSCRIPTIONS',
        details: subErr.details ?? undefined,
        hint: subErr.hint ?? undefined,
        supabaseCode: subErr.code,
      },
      { status: 500 }
    );
  }

  const usage = await checkDailyResponseUsage(user.id, user.email);

  let characterCount = 0;
  try {
    characterCount = await countCharactersForUser(user.id);
  } catch {
    // non-critical — continue with 0
  }

  const rawCharLimit = LIMITS[usage.plan].maxCharacters;
  const characterLimit = Number.isFinite(rawCharLimit) ? rawCharLimit : null;

  return NextResponse.json({
    ...usage,
    characterCount,
    characterLimit,
  });
}
