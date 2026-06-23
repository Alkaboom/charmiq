import { NextResponse } from 'next/server';

import { createClient } from '@/lib/supabase/server';

type Body = {
  q1?: string;
  q2?: string;
  q3?: string;
  q4?: string;
  q5?: string;
  result_type?: string;
};

export async function POST(request: Request) {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user?.id || !user.email) {
    return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
  }

  let body: Body;
  try {
    body = (await request.json()) as Body;
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 });
  }

  const row = {
    user_id: user.id,
    email: user.email,
    q1_texting_problem: body.q1 ?? null,
    q2_texting_rating: body.q2 ?? null,
    q3_main_goal: body.q3 ?? null,
    q4_age_range: body.q4 ?? null,
    q5_discovery_source: body.q5 ?? null,
    result_type: body.result_type ?? null,
    updated_at: new Date().toISOString(),
  };

  const { error } = await supabase.from('user_onboarding_responses').upsert(row, {
    onConflict: 'user_id',
  });

  if (error) {
    const missingTable = error.message.includes('user_onboarding_responses');
    return NextResponse.json(
      {
        error: missingTable
          ? 'Onboarding table missing. Run supabase/migrations/20260528_user_onboarding_responses.sql in Supabase.'
          : error.message,
      },
      { status: missingTable ? 503 : 500 },
    );
  }

  return NextResponse.json({ ok: true });
}
