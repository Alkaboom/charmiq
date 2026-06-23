import { NextResponse } from 'next/server';

import { isAvatarId } from '@/constants/avatars';
import { isAdminEmail } from '@/lib/auth-admin';
import { generateResponses } from '@/lib/ai';
import { messageRowsToHistoryPairs } from '@/lib/conversation';
import { createClient } from '@/lib/supabase/server';
import { trackAiPaywall, trackAiSuccess } from '@/lib/analytics';
import { checkDailyResponseUsage, getSubscriptionPlan, incrementResponseUsage } from '@/lib/usage';

export async function POST(request: Request) {
  console.log('=== GENERATE CALLED ===');
  console.log('API Key exists:', !!process.env.OPENROUTER_API_KEY);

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

  const parsedBody = body as {
    characterId?: string;
    avatarId?: string;
    theirMessage?: string;
    theirMessageImageBase64?: string;
    theirMessageImageMediaType?: string;
  };

  const characterId = String(parsedBody.characterId ?? '').trim();
  const theirMessage = String(parsedBody.theirMessage ?? '').trim();
  const avatarId = parsedBody.avatarId ?? 'charmer';

  if (!characterId) {
    return NextResponse.json({ error: 'characterId is required' }, { status: 400 });
  }
  if (!isAvatarId(avatarId)) {
    return NextResponse.json({ error: 'Invalid avatar' }, { status: 400 });
  }

  if (avatarId === 'freak20') {
    const plan = await getSubscriptionPlan(user.id, user.email);
    if (plan !== 'elite' && !isAdminEmail(user.email)) {
      return NextResponse.json(
        { error: 'Freak 2.0 is available on Elite only.', code: 'ELITE_ONLY' },
        { status: 403 },
      );
    }
  }

  if (!theirMessage) {
    return NextResponse.json(
      { error: 'Paste their message or upload a screenshot of their latest message.' },
      { status: 400 }
    );
  }

  const usage = await checkDailyResponseUsage(user.id, user.email);
  if (!usage.allowed) {
    trackAiPaywall(user.id, 'generate');
    return NextResponse.json(
      { error: 'Daily response limit reached', code: 'PAYWALL', usage },
      { status: 402 }
    );
  }

  const { data: character, error: chError } = await supabase
    .from('characters')
    .select('*')
    .eq('id', characterId)
    .eq('user_id', user.id)
    .maybeSingle();

  if (chError || !character) {
    return NextResponse.json({ error: 'Character not found' }, { status: 404 });
  }

  if (!character.is_trained) {
    return NextResponse.json({ error: 'Finish training this character first.' }, { status: 400 });
  }

  const { data: priorMessages, error: msgError } = await supabase
    .from('messages')
    .select('id, their_message, chosen_response, created_at')
    .eq('character_id', characterId)
    .eq('user_id', user.id)
    .order('created_at', { ascending: true });

  if (msgError) {
    return NextResponse.json({ error: msgError.message }, { status: 500 });
  }

  const messages = priorMessages ?? [];
  const historyPairs = messageRowsToHistoryPairs(messages);

  // Cast to access extra analysis columns (may be undefined if migration not yet run)
  const ch = character as Record<string, unknown>;

  const characterContext = [
    `Name: ${character.name}`,
    `Platform: ${character.platform}`,
    character.context ? `Relationship context / how they met: ${character.context}` : null,
    ch.conversation_context ? `Conversation context and dynamic: ${String(ch.conversation_context)}` : null,
    ch.communication_style ? `Her communication style: ${String(ch.communication_style)}` : null,
    ch.personality_tone ? `Her personality tone: ${String(ch.personality_tone)}` : null,
    ch.personality_extract ? `Her personality summary: ${String(ch.personality_extract)}` : null,
    character.personality_notes ? `Detailed personality notes (from training): ${character.personality_notes}` : null,
  ].filter(Boolean).join('\n');

  let generated;
  try {
    generated = await generateResponses(
      avatarId,
      characterContext,
      historyPairs,
      theirMessage,
    );
    console.log('Generate success:', {
      option_a: generated.option_a?.slice(0, 80),
      option_b: generated.option_b?.slice(0, 80),
      option_c: generated.option_c?.slice(0, 80),
    });
  } catch (e) {
    console.error('Generate error:', e);
    const raw = e instanceof Error ? e.message : '';
    // Return clean user-facing messages — never expose raw AI errors
    let msg = 'Something went wrong generating responses. Please try again.';
    if (raw.includes('key is invalid') || raw.includes('API key')) msg = 'AI service key issue — contact support.';
    else if (raw.includes('busy') || raw.includes('429')) msg = 'AI service is busy. Please try again in a moment.';
    else if (raw.includes('unavailable') || raw.includes('5')) msg = 'AI service is temporarily down. Please try again.';
    return NextResponse.json({ error: msg }, { status: 500 });
  }

  const { data: last } = await supabase
    .from('messages')
    .select('id, their_message, chosen_response')
    .eq('character_id', characterId)
    .eq('user_id', user.id)
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle();

  const storedTheir = theirMessage || '(Image message)';
  const canReusePendingRow =
    !!last &&
    !last.chosen_response &&
    theirMessage.length > 0 &&
    last.their_message === theirMessage;

  let messageId: string;

  if (canReusePendingRow && last) {
    const { data: updated, error: upError } = await supabase
      .from('messages')
      .update({
        response_smooth: generated.option_a,
        response_warm: generated.option_b,
        response_direct: generated.option_c,
        avatar_used: avatarId,
      })
      .eq('id', last.id)
      .select('id')
      .single();

    if (upError || !updated) {
      return NextResponse.json({ error: upError?.message ?? 'Update failed' }, { status: 500 });
    }
    messageId = updated.id;
  } else {
    const { data: inserted, error: insError } = await supabase
      .from('messages')
      .insert({
        character_id: characterId,
        user_id: user.id,
        their_message: storedTheir,
        response_smooth: generated.option_a,
        response_warm: generated.option_b,
        response_direct: generated.option_c,
        chosen_response: null,
        avatar_used: avatarId,
      })
      .select('id')
      .single();

    if (insError || !inserted) {
      return NextResponse.json({ error: insError?.message ?? 'Insert failed' }, { status: 500 });
    }
    messageId = inserted.id;
  }

  await incrementResponseUsage(user.id, user.email);
  await trackAiSuccess(user.id, 'generate');
  const usageAfter = await checkDailyResponseUsage(user.id, user.email);

  await supabase
    .from('characters')
    .update({ selected_avatar: avatarId })
    .eq('id', characterId)
    .eq('user_id', user.id);

  return NextResponse.json({
    messageId,
    responses: {
      option_a: generated.option_a,
      option_b: generated.option_b,
      option_c: generated.option_c,
      strategy_a: generated.strategy_a,
      strategy_b: generated.strategy_b,
      strategy_c: generated.strategy_c,
    },
    usage: usageAfter,
  });
}
