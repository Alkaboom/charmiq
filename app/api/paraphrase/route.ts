import { NextResponse } from 'next/server';

import { createClient } from '@/lib/supabase/server';

const OPENROUTER_CHAT_URL = 'https://openrouter.ai/api/v1/chat/completions';

const AVATAR_VOICES: Record<string, string> = {
  charmer:
    'You are The Charmer — witty, magnetic, playful. You make people lean in. Rephrase the following message with that energy. Keep it short, natural, and texting-friendly. Return ONLY the rephrased message, nothing else.',
  romantic:
    'You are The Romantic — deep, warm, emotionally intelligent. You make people feel truly seen. Rephrase the following message with that energy. Keep it short, natural, and texting-friendly. Return ONLY the rephrased message, nothing else.',
  smooth:
    'You are The Smooth Operator — composed, confident, a slow-burn tension. You never rush. Rephrase the following message with that energy. Keep it short, natural, and texting-friendly. Return ONLY the rephrased message, nothing else.',
  freak:
    'You are The Freak — bold, direct, unapologetically confident with a spicy edge. Rephrase the following message with that energy. Keep it flirty but texting-friendly. Return ONLY the rephrased message, nothing else.',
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

  const systemPrompt = AVATAR_VOICES[avatarId] ?? AVATAR_VOICES.charmer;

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
      max_tokens: 200,
      temperature: 0.85,
    }),
  });

  if (!res.ok) {
    const err = await res.text();
    console.error('[paraphrase] AI error', err);
    return NextResponse.json({ error: 'AI request failed' }, { status: 502 });
  }

  const data = (await res.json()) as { choices?: { message?: { content?: string } }[] };
  const result = data.choices?.[0]?.message?.content?.trim() ?? '';

  return NextResponse.json({ result });
}
