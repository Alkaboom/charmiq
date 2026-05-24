import { NextResponse } from 'next/server';

import { mapDeepReadRecord, runDeepReadAnalysis } from '@/lib/deep-read-analyze';
import { getCharmChatPrompt } from '@/lib/charm-prompt';
import { sanitizeCharmText } from '@/lib/charm-text';
import { interestDelta } from '@/lib/deep-read-interest';
import { normalizeBase64 } from '@/lib/deep-read-storage';
import { readSessionMeta } from '@/lib/deep-read-ui';
import { createClient } from '@/lib/supabase/server';
import { checkDailyResponseUsage, incrementResponseUsage } from '@/lib/usage';
import type { CharmMessage, DeepReadAnalysis } from '@/types/deep-read';

const OPENROUTER_URL = 'https://openrouter.ai/api/v1/chat/completions';
const CHAT_MODEL = 'x-ai/grok-4.3';

type PostBody = {
  deepReadId?: string;
  characterId?: string;
  message?: string;
  analysisJson?: DeepReadAnalysis;
  chatHistory?: Array<{ role: string; content: string }>;
  profileName?: string;
  customName?: string;
  platform?: string;
  tags?: string[];
  screenshots?: Array<{ base64: string; mimeType?: string }>;
};

function openRouterHeaders(): Record<string, string> {
  const key = process.env.OPENROUTER_API_KEY?.trim();
  if (!key) throw new Error('OPENROUTER_API_KEY is not configured.');
  return {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${key}`,
    'HTTP-Referer': 'https://charmiqapp.online',
    'X-Title': 'CharmIQ',
  };
}

function normalizeScreenshots(raw: PostBody['screenshots']) {
  if (!raw?.length) return [];
  return raw.map((item) => ({
    base64: normalizeBase64(item.base64),
    mimeType: item.mimeType || 'image/jpeg',
  }));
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
  const message = body.message?.trim() ?? '';
  const newScreenshots = normalizeScreenshots(body.screenshots);

  if (!deepReadId || (!message && newScreenshots.length < 1)) {
    return NextResponse.json({ error: 'Missing message or screenshots' }, { status: 400 });
  }

  const { data: session } = await supabase
    .from('deep_reads')
    .select('*')
    .eq('id', deepReadId)
    .eq('user_id', user.id)
    .maybeSingle();

  if (!session) {
    return NextResponse.json({ error: 'Deep Read session not found' }, { status: 404 });
  }

  const sessionRow = session as Record<string, unknown>;
  const analysisJsonStored = sessionRow.analysis_json as DeepReadAnalysis | null;
  if (!analysisJsonStored) {
    return NextResponse.json({ error: 'No analysis yet' }, { status: 400 });
  }

  const sessionMeta = readSessionMeta(analysisJsonStored, {
    custom_name: sessionRow.custom_name as string | null | undefined,
    profile_name: sessionRow.profile_name as string | null | undefined,
    platform: sessionRow.platform as string | null | undefined,
  });
  const customName = body.customName?.trim() || body.profileName?.trim() || sessionMeta.custom_name;
  const platform = body.platform?.trim() || sessionMeta.platform;

  const usageBefore = await checkDailyResponseUsage(user.id, user.email);
  if (!usageBefore.allowed) {
    return NextResponse.json(
      { error: 'No prompts remaining', code: 'PAYWALL', usage: usageBefore },
      { status: 402 },
    );
  }

  let analysisJson = body.analysisJson ?? analysisJsonStored;
  let screenshot_urls = (sessionRow.screenshot_urls as string[]) ?? [];
  let interest_history = sessionRow.interest_history;
  let previous_score: number | null = null;
  let interest_delta: number | null = null;
  let reanalyzed = false;

  if (newScreenshots.length > 0 && process.env.OPENROUTER_API_KEY?.trim()) {
    try {
      const analyzeResult = await runDeepReadAnalysis({
        supabase,
        userId: user.id,
        deepReadId,
        customName,
        platform,
        newScreenshots,
        existing: sessionRow,
        preserveCharmMessages: true,
        userMessage: message || undefined,
      });
      analysisJson = analyzeResult.analysis;
      screenshot_urls = analyzeResult.screenshot_urls;
      interest_history = analyzeResult.interest_history;
      previous_score = analyzeResult.previous_score;
      interest_delta =
        previous_score !== null ? interestDelta(previous_score, analysisJson.interest_level) : null;
      reanalyzed = true;
    } catch (e) {
      console.error('[deep-read/chat] reanalyze failed:', e);
    }
  }

  const tags = Array.isArray(body.tags) ? body.tags.filter((t) => typeof t === 'string') : [];
  const chatNote = reanalyzed
    ? `User just shared ${newScreenshots.length} new screenshot(s). Interest is now ${analysisJson.interest_level}%.`
    : '';
  const system = getCharmChatPrompt(customName, platform, tags, analysisJson);
  const systemWithContext = chatNote ? `${system}\n\n${chatNote}` : system;

  const history = (body.chatHistory ?? []).slice(-20).map((m) => ({
    role: (m.role === 'charm' || m.role === 'assistant' ? 'assistant' : 'user') as 'user' | 'assistant',
    content: m.content,
  }));

  const userContent =
    message ||
    'I just added new screenshots. What changed and what should I do next?';

  let reply: string;
  try {
    const res = await fetch(OPENROUTER_URL, {
      method: 'POST',
      headers: openRouterHeaders(),
      body: JSON.stringify({
        model: CHAT_MODEL,
        messages: [
          { role: 'system', content: systemWithContext },
          ...history,
          { role: 'user', content: userContent },
        ],
        temperature: 0.85,
        max_tokens: 800,
      }),
      signal: AbortSignal.timeout(90_000),
    });

    if (!res.ok) {
      const errText = await res.text();
      throw new Error(`[${CHAT_MODEL}] HTTP ${res.status}: ${errText.slice(0, 400)}`);
    }

    const data = (await res.json()) as { choices?: Array<{ message?: { content?: string | null } }> };
    const content = data.choices?.[0]?.message?.content?.trim();
    if (!content) throw new Error(`[${CHAT_MODEL}] Empty response content`);
    reply = sanitizeCharmText(content);
  } catch (e) {
    console.error('[deep-read/chat]', e);
    return NextResponse.json(
      { error: e instanceof Error ? e.message : 'Charm chat failed' },
      { status: 502 },
    );
  }

  await incrementResponseUsage(user.id, user.email);

  const now = new Date().toISOString();
  const userMsg: CharmMessage = {
    role: 'user',
    content: userContent,
    timestamp: now,
    screenshot_paths: newScreenshots.length > 0 ? screenshot_urls.slice(-newScreenshots.length) : undefined,
  };
  const charmMsg: CharmMessage = { role: 'charm', content: reply, timestamp: now };

  const prev = (sessionRow.charm_messages as CharmMessage[]) ?? [];
  const charm_messages = [...prev, userMsg, charmMsg];

  await supabase
    .from('deep_reads')
    .update({
      analysis_json: analysisJson,
      screenshot_urls,
      interest_history,
      charm_messages,
      updated_at: now,
    })
    .eq('id', deepReadId);

  const { data: updated } = await supabase.from('deep_reads').select('*').eq('id', deepReadId).single();

  const usageAfter = await checkDailyResponseUsage(user.id, user.email);
  const promptsRemaining = usageAfter.unlimited
    ? null
    : Math.max((usageAfter.dailyLimit ?? 0) - usageAfter.usedToday, 0);

  return NextResponse.json({
    reply,
    reanalyzed,
    analysis: analysisJson,
    record: updated ? mapDeepReadRecord(updated as Record<string, unknown>) : undefined,
    previous_score,
    interest_delta,
    usage: usageAfter,
    prompts_remaining: promptsRemaining,
  });
}
