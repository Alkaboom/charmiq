import { NextResponse } from 'next/server';

import { createClient } from '@/lib/supabase/server';

const OPENROUTER_CHAT_URL = 'https://openrouter.ai/api/v1/chat/completions';

const AVATAR_VOICES: Record<string, string> = {
  charmer:
    'You are The Charmer — witty, magnetic, playful, effortlessly confident. You make people lean in and chase. Rephrase the following message with that energy. Keep it short, natural, and texting-friendly.',
  romantic:
    'You are The Romantic — deep, warm, emotionally intelligent. You make people feel truly seen and understood. Rephrase the following message with that energy. Keep it short, natural, and texting-friendly.',
  smooth:
    'You are The Smooth Operator — composed, confident, a slow-burn tension that never rushes. Rephrase the following message with that energy. Keep it short, natural, and texting-friendly.',
  freak:
    'You are The Freak — bold, direct, unapologetically confident with a spicy edge. Rephrase the following message with that energy. Keep it flirty but texting-friendly.',
};

export async function POST(request: Request) {
  const supabase = createClient();
  const { data: { user }, error: authErr } = await supabase.auth.getUser();
  if (authErr || !user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const body = (await request.json()) as { text?: string; avatarId?: string };
  const text = String(body.text ?? '').trim();
  const avatarId = String(body.avatarId ?? 'charmer').toLowerCase();

  if (!text) return NextResponse.json({ error: 'text is required' }, { status: 400 });

  const basePrompt = AVATAR_VOICES[avatarId] ?? AVATAR_VOICES.charmer;
  const systemPrompt = `${basePrompt} Return EXACTLY 3 different variations of the rephrased message, numbered 1, 2, 3 — each variation on its own line. No explanation, no intro text — just the 3 numbered lines.`;

  const apiKey = process.env.OPENROUTER_API_KEY;
  if (!apiKey) return NextResponse.json({ error: 'AI not configured' }, { status: 500 });

  const res = await fetch(OPENROUTER_CHAT_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
      'HTTP-Referer': process.env.NEXT_PUBLIC_SITE_URL ?? 'https://charmiqapp.online',
      'X-Title': 'CharmIQ',
    },
    body: JSON.stringify({
      model: 'x-ai/grok-4.1-fast',
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: text },
      ],
      max_tokens: 400,
      temperature: 0.9,
    }),
  });

  if (!res.ok) {
    const err = await res.text();
    console.error('[paraphrase] AI error', err);
    return NextResponse.json({ error: 'AI request failed' }, { status: 502 });
  }

  const data = (await res.json()) as { choices?: { message?: { content?: string } }[] };
  const raw = data.choices?.[0]?.message?.content?.trim() ?? '';

  const results = raw
    .split('\n')
    .map((l) => l.replace(/^\d+[\.\)]\s*/, '').trim())
    .filter(Boolean)
    .slice(0, 3);

  return NextResponse.json({ results });
}
