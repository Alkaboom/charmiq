import { NextResponse } from 'next/server';

import { createClient } from '@/lib/supabase/server';

const OPENROUTER_CHAT_URL = 'https://openrouter.ai/api/v1/chat/completions';

/* ─── Content-type context injected before the prompt ───────────── */
const CONTENT_TYPE_CONTEXT: Record<string, string> = {
  photo: 'You are looking at a photo of her. Focus on her physical features — eyes, smile, hair, style, the energy she gives off.',
  bio: 'You are looking at her bio text. Focus on what she wrote about herself — her personality, interests, or how she describes herself.',
  story: 'You are looking at her Instagram story. Focus on what she chose to share — her environment, activity, mood, or any genuine detail visible.',
};

/* ─── System prompt ──────────────────────────────────────────────── */
function buildPrompt(contentType: string, detailOverride?: string, variationSeed = 0): string {
  const context = CONTENT_TYPE_CONTEXT[contentType] ?? CONTENT_TYPE_CONTEXT.photo;

  let prompt = `You are writing charming personalised opening messages for a confident man.

You are looking at her Instagram profile, photo, or bio screenshot.

${context}

IGNORE completely:
- Any vinyl or music sticker on the image
- Song names or artist names
- Instagram highlight labels
- Any overlay text or UI elements
- Her username or handle

FOCUS only on:
- Her physical features if visible in the photo — eyes, smile, hair, style, energy she gives off
- Any genuine detail from her bio text
- The vibe or aesthetic of her photo

Write 3 opening messages. Each one should feel like it was written just for her based on what you actually see.

Tone options — write one of each:
A: Charming and smooth — notices something specific about her with quiet confidence
B: Teasing and playful — challenges or lightly pokes fun at something you notice about her
C: Sarcastic and witty — a clever observation that makes her laugh or want to clap back

Rules:
- Never start with hey hi or hello
- Never say you are beautiful or gorgeous
- Be specific to what you actually see
- Keep each one under 20 words
- Do not mention the word photo or picture
- Write like a man who notices things other men miss

Examples of the right tone:
If she has curly hair:
A: those curls have been living rent free in my head all week
B: bet you spend 45 minutes on those curls then pretend it was effortless
C: your hair said choose chaos today and honestly respect

If her bio says she is a nurse:
A: saving lives by day and probably the most interesting person in any room by night
B: a nurse who actually looks like this should come with a warning
C: you have the power to either save me or finish me off`;

  if (detailOverride?.trim()) {
    prompt += `\n\nFocus specifically on this detail: ${detailOverride.trim()}`;
  }

  if (variationSeed > 0) {
    prompt += `\n\nThis is regeneration attempt #${variationSeed}. You MUST use completely different angles, phrasing, and observations. Do not repeat the same structure or tone from previous attempts.`;
  }

  prompt += `\n\nReturn ONLY a raw JSON object with no markdown no backticks:\n{"a": "opener1", "b": "opener2", "c": "opener3"}`;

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
    contentType?: string;
    detailOverride?: string;
    variationSeed?: number;
  };

  const images = body.images ?? [];
  if (images.length === 0) {
    return NextResponse.json({ error: 'At least one image is required' }, { status: 400 });
  }

  const apiKey = process.env.OPENROUTER_API_KEY;
  if (!apiKey) return NextResponse.json({ error: 'AI not configured' }, { status: 500 });

  const systemPrompt = buildPrompt(
    body.contentType ?? 'photo',
    body.detailOverride,
    body.variationSeed ?? 0,
  );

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
      max_tokens: 350,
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

  // Parse JSON response {"a": ..., "b": ..., "c": ...}
  try {
    const cleaned = raw.replace(/```[a-z]*\n?/g, '').replace(/```/g, '').trim();
    const parsed = JSON.parse(cleaned) as { a?: string; b?: string; c?: string };
    const lines = [parsed.a, parsed.b, parsed.c].filter(Boolean) as string[];
    if (lines.length === 3) return NextResponse.json({ lines });
  } catch {
    // fall through to label-based parsing
  }

  // Fallback: parse A: B: C: labeled lines
  const lines: string[] = [];
  for (const label of ['A', 'B', 'C']) {
    const match = raw.match(new RegExp(`${label}:\\s*(.+?)(?=\\n[A-C]:|$)`, 's'));
    if (match) lines.push(match[1].trim().replace(/\n.*/s, '').trim());
  }
  if (lines.length === 3) return NextResponse.json({ lines });

  // Last resort: split by newline
  const fallback = raw
    .split('\n')
    .map((l) => l.replace(/^[ABC]:\s*/, '').replace(/^\d+[\.\)]\s*/, '').trim())
    .filter(Boolean)
    .slice(0, 3);
  return NextResponse.json({ lines: fallback });
}
