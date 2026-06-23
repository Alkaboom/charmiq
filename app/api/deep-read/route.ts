import { NextResponse } from 'next/server';

import { mapDeepReadRecord, runDeepReadAnalysis } from '@/lib/deep-read-analyze';
import { normalizeBase64 } from '@/lib/deep-read-storage';
import { readSessionMeta } from '@/lib/deep-read-ui';
import { createClient } from '@/lib/supabase/server';
import { trackAiPaywall, trackAiSuccess } from '@/lib/analytics';
import { checkDailyResponseUsage, getSubscriptionPlan, incrementResponseUsage } from '@/lib/usage';
import type { DeepReadAnalysis } from '@/types/deep-read';

type PostBody = {
  deepReadId?: string;
  characterId?: string;
  screenshots?: string[] | Array<{ base64: string; mimeType?: string }>;
  profileName?: string;
  customName?: string;
  platform?: string;
  tags?: string[];
};

function errorMessage(e: unknown): string {
  if (e instanceof Error) return e.message;
  try {
    return JSON.stringify(e);
  } catch {
    return String(e);
  }
}

function normalizeScreenshots(raw: PostBody['screenshots']) {
  if (!raw?.length) return [];
  return raw.map((item) => {
    if (typeof item === 'string') {
      return { base64: normalizeBase64(item), mimeType: 'image/jpeg' };
    }
    return { base64: normalizeBase64(item.base64), mimeType: item.mimeType || 'image/jpeg' };
  });
}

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

  const deepReadId = body.deepReadId ?? body.characterId;
  const customName = String(body.customName ?? body.profileName ?? '').trim();
  const platform = String(body.platform ?? 'Messages').trim() || 'Messages';
  const newScreenshots = normalizeScreenshots(body.screenshots);

  if (newScreenshots.length < 1) {
    return NextResponse.json({ error: 'Provide at least one screenshot' }, { status: 400 });
  }

  if (!process.env.OPENROUTER_API_KEY?.trim()) {
    return NextResponse.json({ error: 'OPENROUTER_API_KEY is not configured.' }, { status: 500 });
  }

  const usageBefore = await checkDailyResponseUsage(user.id, user.email);
  if (!usageBefore.allowed) {
    trackAiPaywall(user.id, 'deep_read');
    return NextResponse.json(
      { error: 'No prompts remaining', code: 'PAYWALL', usage: usageBefore },
      { status: 402 },
    );
  }

  let existing: Record<string, unknown> | null = null;
  let sessionId = deepReadId;

  if (deepReadId) {
    const { data } = await supabase
      .from('deep_reads')
      .select('*')
      .eq('id', deepReadId)
      .eq('user_id', user.id)
      .maybeSingle();
    existing = data as Record<string, unknown> | null;
    if (!existing) {
      return NextResponse.json({ error: 'Deep Read session not found' }, { status: 404 });
    }
  } else if (!customName) {
    return NextResponse.json({ error: 'Name is required' }, { status: 400 });
  }

  if (!sessionId) {
    const stub = {
      user_id: user.id,
      character_id: null,
      screenshot_urls: [],
      analysis_json: null,
      interest_history: [],
      charm_messages: [],
      updated_at: new Date().toISOString(),
    };
    const { data: created, error: createErr } = await supabase
      .from('deep_reads')
      .insert(stub)
      .select('id')
      .single();
    if (createErr || !created?.id) {
      return NextResponse.json({ error: createErr?.message ?? 'Could not create session' }, { status: 500 });
    }
    sessionId = String(created.id);
  }

  const existingAnalysis = existing?.analysis_json as DeepReadAnalysis | undefined;
  const rowMeta = {
    custom_name: existing?.custom_name as string | null | undefined,
    profile_name: existing?.profile_name as string | null | undefined,
    platform: existing?.platform as string | null | undefined,
  };
  const resolvedName =
    customName ||
    readSessionMeta(existingAnalysis ?? ({} as DeepReadAnalysis), rowMeta).custom_name;
  const resolvedPlatform =
    platform || readSessionMeta(existingAnalysis ?? ({} as DeepReadAnalysis), rowMeta).platform;

  const tagList = Array.isArray(body.tags) ? body.tags.filter((t) => typeof t === 'string') : [];

  let result;
  try {
    result = await runDeepReadAnalysis({
      supabase,
      userId: user.id,
      deepReadId: sessionId!,
      customName: resolvedName,
      platform: resolvedPlatform,
      newScreenshots,
      tags: tagList,
      existing,
      preserveCharmMessages: Boolean(existing?.charm_messages),
    });
  } catch (e) {
    console.error('Deep Read failed:', errorMessage(e));
    return NextResponse.json({ error: errorMessage(e) }, { status: 500 });
  }

  await incrementResponseUsage(user.id, user.email);
  await trackAiSuccess(user.id, 'deep_read');

  const corePayload: Record<string, unknown> = {
    user_id: user.id,
    character_id: null,
    screenshot_urls: result.screenshot_urls,
    analysis_json: result.analysis,
    interest_history: result.interest_history,
    charm_messages: result.charm_messages,
    updated_at: new Date().toISOString(),
  };

  const extendedPayload = { ...corePayload, custom_name: resolvedName, platform: resolvedPlatform };

  let saved;
  if (existing?.id) {
    let { data, error } = await supabase
      .from('deep_reads')
      .update(extendedPayload)
      .eq('id', existing.id)
      .select('*')
      .single();
    if (error && /custom_name|platform|schema cache/i.test(error.message)) {
      ({ data, error } = await supabase
        .from('deep_reads')
        .update(corePayload)
        .eq('id', existing.id)
        .select('*')
        .single());
    }
    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }
    saved = data;
  } else {
    let { data, error } = await supabase
      .from('deep_reads')
      .update(extendedPayload)
      .eq('id', sessionId)
      .select('*')
      .single();
    if (error && /custom_name|platform|schema cache/i.test(error.message)) {
      ({ data, error } = await supabase
        .from('deep_reads')
        .update(corePayload)
        .eq('id', sessionId)
        .select('*')
        .single());
    }
    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }
    saved = data;
  }

  const usageAfter = await checkDailyResponseUsage(user.id, user.email);
  const plan = await getSubscriptionPlan(user.id, user.email);
  const promptsRemaining = usageAfter.unlimited
    ? null
    : Math.max((usageAfter.dailyLimit ?? 0) - usageAfter.usedToday, 0);

  return NextResponse.json({
    analysis: result.analysis,
    record: mapDeepReadRecord(saved as Record<string, unknown>),
    previous_score: result.previous_score,
    interest_delta:
      result.previous_score !== null
        ? result.analysis.interest_level - result.previous_score
        : null,
    usage: usageAfter,
    plan,
    prompts_remaining: promptsRemaining,
  });
}
