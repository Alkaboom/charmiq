import { NextResponse } from 'next/server';

import { isAvatarId } from '@/constants/avatars';
import { serializeErrorForLog } from '@/lib/server-errors';
import { createClient } from '@/lib/supabase/server';

const TRAINING_BUCKET = 'training';

type Params = { params: { id: string } };

/** Remove all objects under `{userId}/{characterId}/` in the training bucket. */
async function removeTrainingFilesForCharacter(
  supabase: ReturnType<typeof createClient>,
  userId: string,
  characterId: string
): Promise<{ error: string | null }> {
  const prefix = `${userId}/${characterId}`;
  const { data: listed, error: listErr } = await supabase.storage.from(TRAINING_BUCKET).list(prefix, {
    limit: 1000,
  });

  if (listErr) {
    console.error('[delete character] storage list failed', { prefix, ...serializeErrorForLog(listErr) });
    return { error: listErr.message };
  }

  const paths = (listed ?? [])
    .filter((f) => f.name)
    .map((f) => `${prefix}/${f.name}`);

  if (paths.length === 0) {
    return { error: null };
  }

  const { error: rmErr } = await supabase.storage.from(TRAINING_BUCKET).remove(paths);
  if (rmErr) {
    console.error('[delete character] storage remove failed', { count: paths.length, ...serializeErrorForLog(rmErr) });
    return { error: rmErr.message };
  }
  return { error: null };
}

export async function GET(_request: Request, { params }: Params) {
  const supabase = createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { data, error } = await supabase
    .from('characters')
    .select('*')
    .eq('id', params.id)
    .eq('user_id', user.id)
    .maybeSingle();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
  if (!data) {
    return NextResponse.json({ error: 'Not found' }, { status: 404 });
  }

  return NextResponse.json(data);
}

export async function PATCH(request: Request, { params }: Params) {
  const supabase = createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
  }

  const parsedBody = body as { selected_avatar?: string };

  if (parsedBody.selected_avatar !== undefined) {
    if (!isAvatarId(parsedBody.selected_avatar)) {
      return NextResponse.json({ error: 'Invalid avatar' }, { status: 400 });
    }
  }

  const { data, error } = await supabase
    .from('characters')
    .update({
      ...(parsedBody.selected_avatar !== undefined ? { selected_avatar: parsedBody.selected_avatar } : {}),
    })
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

/**
 * Deletes the character row (FK on delete cascade: training_screenshots, messages,
 * character_training_log). Storage objects under `userId/characterId/` are removed first.
 */
export async function DELETE(_request: Request, { params }: Params) {
  const supabase = createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const id = params.id;

  const { data: row, error: fetchErr } = await supabase
    .from('characters')
    .select('id, name, user_id')
    .eq('id', id)
    .eq('user_id', user.id)
    .maybeSingle();

  if (fetchErr) {
    console.error('[delete character] fetch', serializeErrorForLog(fetchErr));
    return NextResponse.json({ error: fetchErr.message }, { status: 500 });
  }
  if (!row) {
    return NextResponse.json({ error: 'Not found' }, { status: 404 });
  }

  const storageResult = await removeTrainingFilesForCharacter(supabase, user.id, id);
  if (storageResult.error) {
    return NextResponse.json(
      {
        error: `Could not remove training files: ${storageResult.error}`,
        stage: 'storage',
      },
      { status: 500 }
    );
  }

  const { error: delErr } = await supabase.from('characters').delete().eq('id', id).eq('user_id', user.id);

  if (delErr) {
    console.error('[delete character] delete row', serializeErrorForLog(delErr));
    return NextResponse.json({ error: delErr.message, stage: 'db' }, { status: 500 });
  }

  return NextResponse.json({ ok: true, name: row.name });
}
