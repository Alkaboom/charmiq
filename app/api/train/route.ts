import { NextResponse } from 'next/server';

import {
  analyseCharacter,
  analyseCharacterFromChatLog,
  analyseScreenshotsComplete,
  personalityNotesFromAnalysis,
  buildPersonalityNotes,
  extractLastMessageFromChatLog,
} from '@/lib/ai';
import { errorMessageForClient, serializeErrorForLog } from '@/lib/server-errors';
import { pathsToImageParts } from '@/lib/images';
import { createClient } from '@/lib/supabase/server';
import { trackAiPaywall, trackAiSuccess } from '@/lib/analytics';
import { checkDailyResponseUsage, incrementResponseUsage } from '@/lib/usage';

export const runtime = 'nodejs';
export const maxDuration = 300;

export async function POST(request: Request) {
  try {
    const supabase = createClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json({ error: 'Unauthorized', stage: 'auth' }, { status: 401 });
    }

    // Block training (heavy AI call) when user is out of prompts
    const usage = await checkDailyResponseUsage(user.id, user.email);
    if (!usage.allowed) {
      trackAiPaywall(user.id, 'train');
      return NextResponse.json(
        {
          error: usage.plan === 'free' 
            ? 'Subscribe to train your character.' 
            : 'Out of prompts. Upgrade or wait for daily reset.',
          code: 'PAYWALL',
          stage: 'paywall',
          usage,
        },
        { status: 402 },
      );
    }

    const body = (await request.json()) as {
      characterId?: string;
      chatLog?: string;
      avatarId?: string;
    };
    const characterId = String(body.characterId ?? '').trim();
    let chatLog = typeof body.chatLog === 'string' ? body.chatLog.trim() : '';

    if (!characterId) {
      return NextResponse.json({ error: 'characterId is required', stage: 'validate' }, { status: 400 });
    }

    const { data: character, error: chError } = await supabase
      .from('characters')
      .select('id, name, platform, context, user_id')
      .eq('id', characterId)
      .eq('user_id', user.id)
      .maybeSingle();

    if (chError || !character) {
      console.error('[train] character load failed', serializeErrorForLog(chError ?? new Error('missing')));
      return NextResponse.json({ error: 'Character not found', stage: 'db' }, { status: 404 });
    }

    /* ------------------------------------------------------------------ */
    /* Determine training mode: chat log (text) vs screenshots (images)   */
    /* ------------------------------------------------------------------ */
    const useChatLog = chatLog.length > 100;

    let screenshotCount = 0;
    if (!useChatLog) {
      const { data: shots, error: shError } = await supabase
        .from('training_screenshots')
        .select('image_url')
        .eq('character_id', characterId)
        .eq('user_id', user.id)
        .order('sort_order', { ascending: true });

      if (shError) {
        console.error('[train] training_screenshots query failed', serializeErrorForLog(shError));
        return NextResponse.json(
          { error: shError.message, stage: 'db', details: 'training_screenshots' },
          { status: 500 }
        );
      }

      const paths = (shots ?? []).map((s) => s.image_url).filter(Boolean);
      if (paths.length < 1 || paths.length > 20) {
        return NextResponse.json(
          { error: 'Upload at least 1 training screenshot, or paste a chat log.', stage: 'validate' },
          { status: 400 }
        );
      }
      screenshotCount = paths.length;
    }

    /* ---- Optional: training log row ---- */
    let logId: string | null = null;
    const { data: logRow, error: logInsErr } = await supabase
      .from('character_training_log')
      .insert({
        character_id: characterId,
        user_id: user.id,
        screenshot_count: useChatLog ? 0 : screenshotCount,
        context_description: character.context ?? '',
        platform: character.platform,
        status: 'pending',
      })
      .select('id')
      .maybeSingle();

    if (!logInsErr && logRow?.id) {
      logId = logRow.id;
      await supabase
        .from('character_training_log')
        .update({ status: 'processing' })
        .eq('id', logId)
        .eq('user_id', user.id);
    }

    const markLogFailed = async () => {
      if (!logId) return;
      try {
        await supabase.from('character_training_log').update({ status: 'failed' }).eq('id', logId).eq('user_id', user.id);
      } catch { /* ignore */ }
    };

    const markLogComplete = async (notes: string, trainedAt: string) => {
      if (!logId) return;
      try {
        await supabase
          .from('character_training_log')
          .update({ status: 'complete', trained_at: trainedAt, personality_notes: notes, screenshot_count: useChatLog ? 0 : screenshotCount })
          .eq('id', logId)
          .eq('user_id', user.id);
      } catch { /* ignore */ }
    };

    const characterDescription = [character.name, character.context ?? ''].filter(Boolean).join('\n\n');
    let personality_notes: string;
    let last_message = '';
    let conversation_context = '';
    let screenshotAnalysis: import('@/lib/ai').ScreenshotAnalysis | null = null;

    if (useChatLog) {
      /* ---- Chat-log-based training (text only) ---- */
      try {
        console.info('[train] chat-log mode', { characterId, characterName: character.name, logLength: chatLog.length });
        const analysis = await analyseCharacterFromChatLog(chatLog, character.name, characterDescription, character.platform);
        personality_notes = await buildPersonalityNotes(analysis, chatLog, character.name);
        last_message = extractLastMessageFromChatLog(chatLog, character.name);
        conversation_context = analysis.summary ?? '';
        console.info('[train] chat-log extraction complete', { last_message: last_message.slice(0, 80) });
      } catch (e) {
        console.error('[train] analyseCharacterFromChatLog', serializeErrorForLog(e));
        await markLogFailed();
        return NextResponse.json(
          { error: errorMessageForClient(e, 'Training AI call failed'), stage: 'kimi', details: serializeErrorForLog(e).message },
          { status: 500 }
        );
      }
    } else {
      /* ---- Screenshot-based training ---- */
      const { data: shots } = await supabase
        .from('training_screenshots')
        .select('image_url')
        .eq('character_id', characterId)
        .eq('user_id', user.id)
        .order('sort_order', { ascending: true });

      const paths = (shots ?? []).map((s) => s.image_url).filter(Boolean);

      let trainingImages;
      try {
        console.info('[train] loading screenshots from storage', { count: paths.length, characterId });
        trainingImages = await pathsToImageParts(paths);
      } catch (e) {
        console.error('[train] storage / pathsToImageParts', serializeErrorForLog(e));
        await markLogFailed();
        return NextResponse.json(
          { error: errorMessageForClient(e, 'Failed to load training images'), stage: 'storage', details: serializeErrorForLog(e).message },
          { status: 500 }
        );
      }

      const screenshotPayload = trainingImages.map((img) => ({ base64: img.base64, mimeType: img.mediaType }));

      try {
        // Run personality analysis and full screenshot analysis in parallel
        const [analysis, screenshotData] = await Promise.all([
          analyseCharacter(screenshotPayload, characterDescription, character.platform),
          analyseScreenshotsComplete(screenshotPayload),
        ]);

        personality_notes = personalityNotesFromAnalysis(analysis);
        screenshotAnalysis = screenshotData;
        last_message = screenshotData.last_message;
        conversation_context = screenshotData.conversation_context;

        console.info('[train] screenshot analysis complete', {
          last_message: last_message.slice(0, 80),
          has_context: !!conversation_context,
        });
      } catch (e) {
        console.error('[train] analyseCharacter', serializeErrorForLog(e));
        await markLogFailed();
        return NextResponse.json(
          { error: errorMessageForClient(e, 'Training AI call failed'), stage: 'kimi', details: serializeErrorForLog(e).message },
          { status: 500 }
        );
      }
    }

    const trainedAt = new Date().toISOString();

    /* ---- Core character update (never fails training) ---- */
    const { error: updError } = await supabase
      .from('characters')
      .update({
        personality_notes,
        is_trained: true,
        training_screenshot_count: useChatLog ? 0 : screenshotCount,
        last_trained_at: trainedAt,
      })
      .eq('id', characterId)
      .eq('user_id', user.id);

    if (updError) {
      console.error('[train] character update failed', serializeErrorForLog(updError));
      await markLogFailed();
      return NextResponse.json({ error: updError.message, stage: 'db', details: 'characters update' }, { status: 500 });
    }

    /* ---- Save extra analysis fields (non-blocking — columns may not exist yet) ---- */
    const extraFields: Record<string, string> = {};
    if (last_message) extraFields.last_message = last_message;
    if (conversation_context) extraFields.conversation_context = conversation_context;
    if (screenshotAnalysis?.communication_style) extraFields.communication_style = screenshotAnalysis.communication_style;
    if (screenshotAnalysis?.tone) extraFields.personality_tone = screenshotAnalysis.tone;
    if (screenshotAnalysis?.personality) extraFields.personality_extract = screenshotAnalysis.personality;

    if (Object.keys(extraFields).length > 0) {
      const { error: extraErr } = await supabase
        .from('characters')
        .update(extraFields)
        .eq('id', characterId)
        .eq('user_id', user.id);

      if (extraErr) {
        console.warn('[train] extra fields save skipped (columns may not exist yet):', extraErr.message);
      }
    }

    await markLogComplete(personality_notes, trainedAt);

    await incrementResponseUsage(user.id, user.email);
    await trackAiSuccess(user.id, 'train');

    return NextResponse.json({ ok: true, personality_notes, last_message, conversation_context });
  } catch (e) {
    console.error('[train] unhandled', serializeErrorForLog(e));
    return NextResponse.json(
      { error: errorMessageForClient(e, 'Training failed'), stage: 'unknown', details: serializeErrorForLog(e).message },
      { status: 500 }
    );
  }
}
