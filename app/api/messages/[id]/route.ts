import { NextResponse } from 'next/server';

import { createClient } from '@/lib/supabase/server';

type Params = { params: { id: string } };

export async function PATCH(request: Request, { params }: Params) {
  const supabase = createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const body = (await request.json()) as { chosen_response?: string };
  const chosen = String(body.chosen_response ?? '').trim();
  if (!chosen) {
    return NextResponse.json({ error: 'chosen_response is required' }, { status: 400 });
  }

  const { data, error } = await supabase
    .from('messages')
    .update({ chosen_response: chosen })
    .eq('id', params.id)
    .eq('user_id', user.id)
    .select()
    .maybeSingle();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
  if (!data) {
    return NextResponse.json({ error: 'Not found' }, { status: 404 });
  }

  return NextResponse.json(data);
}
