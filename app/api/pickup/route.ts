import { NextResponse } from 'next/server';

import { createClient } from '@/lib/supabase/server';

const OPENROUTER_CHAT_URL = 'https://openrouter.ai/api/v1/chat/completions';

const CHARMER_PICKUP_PROMPT = `You are The Charmer — witty, magnetic, effortlessly confident, and genuinely fun. You write pickup lines and opening messages that make women actually smile and feel compelled to respond. Your style: specific (never generic), playful (never try-hard), confident (never desperate), and feels completely natural — like something a sharp, interesting guy would actually send.

Look at these screenshots carefully. Reference specific details you see — her photo vibe, something in her bio, what she's doing, where she is, what she's wearing, or the energy she gives off. Be creative and specific rather than generic.

Generate exactly 3 opening messages / pickup lines. Each should use a different approach:
1. A witty, playful opener that references something specific in the image
2. A confident, slightly bold opener that creates intrigue  
3. A smooth, natural opener that sounds like genuine interest

Number them 1, 2, 3. Return only the three lines, nothing else. No explanations.`;

export async function POST(request: Request) {
  const supabase = createClient();
  const { data: { user }, error: authErr } = await supabase.auth.getUser();
  if (authErr || !user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const body = (await request.json()) as {
    images?: { base64: string; mediaType: string }[];
  };

  const images = body.images ?? [];
  if (images.length === 0) {
    return NextResponse.json({ error: 'At least one image is required' }, { status: 400 });
  }

  const apiKey = process.env.OPENROUTER_API_KEY;
  if (!apiKey) return NextResponse.json({ error: 'AI not configured' }, { status: 500 });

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
        {
          role: 'user',
          content: [
            ...imageParts,
            { type: 'text', text: CHARMER_PICKUP_PROMPT },
          ],
        },
      ],
      max_tokens: 500,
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

  const lines = raw
    .split('\n')
    .map((l) => l.replace(/^\d+[\.\)]\s*/, '').trim())
    .filter(Boolean)
    .slice(0, 3);

  return NextResponse.json({ lines });
}
