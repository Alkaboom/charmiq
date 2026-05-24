import { NextResponse } from 'next/server';

import { signScreenshotUrls } from '@/lib/deep-read-storage';
import { createClient } from '@/lib/supabase/server';

type PostBody = {
  deepReadId?: string;
};

export async function POST(request: Request) {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  let body: PostBody;
  try {
    body = (await request.json()) as PostBody;
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
  }

  const deepReadId = body.deepReadId;
  if (!deepReadId) {
    return NextResponse.json({ error: 'deepReadId required' }, { status: 400 });
  }

  const { data: row, error } = await supabase
    .from('deep_reads')
    .select('screenshot_urls')
    .eq('id', deepReadId)
    .eq('user_id', user.id)
    .maybeSingle();

  if (error || !row) {
    return NextResponse.json({ error: 'Session not found' }, { status: 404 });
  }

  const paths = (row.screenshot_urls as string[]) ?? [];
  const signed = await signScreenshotUrls(supabase, paths);

  return NextResponse.json({ screenshots: signed });
}
