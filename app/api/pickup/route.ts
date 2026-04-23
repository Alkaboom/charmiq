import { NextResponse } from 'next/server';

import { createClient } from '@/lib/supabase/server';

const OPENROUTER_CHAT_URL = 'https://openrouter.ai/api/v1/chat/completions';

/* ─── v5 system prompt ───────────────────────────────────────────── */
const BASE_PROMPT = `You are writing playful, teasing opening messages for a confident man.

Read her profile screenshot carefully.

Identify one small, specific detail from:
- her bio
- her photo
- her environment

Ignore:
- music/song overlays
- Instagram UI elements
- highlight names
- usernames or generic labels

Focus only on real, meaningful details.

Task:
Write 3 opening messages based on that detail.

Each message should feel like:
- a playful tease
- a witty observation
- or a light challenge

Rules:
- Never start with hey, hi, or hello
- Never give generic compliments
- Be playful, teasing, slightly bold
- Do not be explicit or sexual

Structure:
- Each line under 15 words
- Each line must feel different:
  one playful assumption
  one teasing challenge
  one witty or slightly sarcastic line

Goal:
Make her curious, slightly challenged, or amused enough to reply.

Output:
Only return 3 lines labeled exactly as:
A:
B:
C:

Example Tone:
Bio: coffee lover
A: you definitely judge people by their coffee order
B: let me guess oat milk wasn't always your personality
C: coffee addiction or character trait be honest`;

function buildPrompt(detailOverride?: string, variationSeed = 0): string {
  let prompt = BASE_PROMPT;
  if (detailOverride?.trim()) {
    prompt += `\n\nFocus specifically on this detail: ${detailOverride.trim()}`;
  }
  if (variationSeed > 0) {
    prompt += `\n\nThis is regeneration attempt #${variationSeed}. You MUST use completely different angles, phrasing, and approaches compared to previous attempts. Vary the structure significantly.`;
  }
  return prompt;
}

/* ─── Route handler ───────────────────────────────────────────────── */
export async function POST(request: Request) {
  const supabase = createClient();
  const { data: { user }, error: authErr } = await supabase.auth.getUser();
  if (authErr || !user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const body = (await request.json()) as {
    images?: { base64: string; mediaType: string }[];
    detailOverride?: string;
    variationSeed?: number;
  };

  const images = body.images ?? [];
  if (images.length === 0) {
    return NextResponse.json({ error: 'At least one image is required' }, { status: 400 });
  }

  const apiKey = process.env.OPENROUTER_API_KEY;
  if (!apiKey) return NextResponse.json({ error: 'AI not configured' }, { status: 500 });

  const systemPrompt = buildPrompt(body.detailOverride, body.variationSeed ?? 0);

  const imageParts = images.map((img) => ({
    type: 'image_url' as const,
    image_url: { url: `data:${img.mediaType};base64,${img.base64}` },
  }));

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
        { role: 'user', content: imageParts },
      ],
      max_tokens: 300,
      temperature: 0.95,
    }),
  });

  if (!res.ok) {
    const err = await res.text();
    console.error('[pickup] AI error', err);
    return NextResponse.json({ error: 'AI request failed' }, { status: 502 });
  }

  const data = (await res.json()) as { choices?: { message?: { content?: string } }[] };
  const raw = data.choices?.[0]?.message?.content?.trim() ?? '';

  // Parse A: B: C: labeled lines
  const lines: string[] = [];
  for (const label of ['A', 'B', 'C']) {
    const match = raw.match(new RegExp(`${label}:\\s*(.+?)(?=\\n[A-C]:|$)`, 's'));
    if (match) {
      lines.push(match[1].trim().replace(/\n.*/s, '').trim());
    }
  }

  // Fallback: split by newline if labels not found
  if (lines.length < 3) {
    const fallback = raw
      .split('\n')
      .map((l) => l.replace(/^[ABC]:\s*/, '').replace(/^\d+[\.\)]\s*/, '').trim())
      .filter(Boolean)
      .slice(0, 3);
    return NextResponse.json({ lines: fallback });
  }

  return NextResponse.json({ lines });
}
