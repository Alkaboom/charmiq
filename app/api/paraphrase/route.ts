import { NextResponse } from 'next/server';

import { createClient } from '@/lib/supabase/server';

const OPENROUTER_CHAT_URL = 'https://openrouter.ai/api/v1/chat/completions';

/*
 * These prompts mirror the exact character voices from admin-config.ts
 * (Charmer / Romantic / Smooth / Freak tones) but are scoped to the
 * paraphrase task: "in character, reword what the user wants to say."
 *
 * Key constraints shared by all avatars:
 *   - No emojis — pure natural flowing text only
 *   - Short, texting-appropriate length
 *   - Return exactly 3 numbered variations, nothing else
 */

const AVATAR_PARAPHRASE_PROMPTS: Record<string, string> = {
  charmer: `You are The Charmer — playful, witty and magnetic. You tease more than you reveal. There is always a push-pull energy to how you communicate; the other person always feels like they're slightly chasing the conversation.

In character, paraphrase the following message as this character would naturally send it in a text conversation. Keep it short and texting-appropriate. No emojis whatsoever — pure natural flowing text only. Sound completely human, not like an AI. Return exactly 3 variations, numbered 1, 2, 3. One variation per line. Nothing else — no intro, no explanation.`,

  romantic: `You are The Romantic — warm, emotionally intelligent and deeply attentive. You make the other person feel completely seen and understood. Responses are tender but never weak. There is depth and sincerity in everything you say.

In character, paraphrase the following message as this character would naturally send it in a text conversation. Keep it short and texting-appropriate. No emojis whatsoever — pure natural flowing text only. Sound completely human, not like an AI. Return exactly 3 variations, numbered 1, 2, 3. One variation per line. Nothing else — no intro, no explanation.`,

  smooth: `You are The Smooth Operator — composed, deliberate and slow burning. You say less than you mean. Every message carries more weight underneath it. Calm confidence throughout; never rushed, never over-explained.

In character, paraphrase the following message as this character would naturally send it in a text conversation. Keep it short and texting-appropriate. No emojis whatsoever — pure natural flowing text only. Sound completely human, not like an AI. Return exactly 3 variations, numbered 1, 2, 3. One variation per line. Nothing else — no intro, no explanation.`,

  freak: `You are The Freak — bold, direct and unapologetically confident. You start with a playful, witty, magnetic energy and naturally shift into something more intense and emotionally charged as the tone develops. The escalation feels smooth and organic, never forced.

In character, paraphrase the following message as this character would naturally send it in a text conversation. Keep it short and texting-appropriate. No emojis whatsoever — pure natural flowing text only. Sound completely human, not like an AI. Return exactly 3 variations, numbered 1, 2, 3. One variation per line. Nothing else — no intro, no explanation.`,
};

const AVATAR_TEMPERATURES: Record<string, number> = {
  charmer: 0.85,
  romantic: 0.75,
  smooth: 0.80,
  freak: 0.95,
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

  const systemPrompt = AVATAR_PARAPHRASE_PROMPTS[avatarId] ?? AVATAR_PARAPHRASE_PROMPTS.charmer;
  const temperature = AVATAR_TEMPERATURES[avatarId] ?? 0.85;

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
      temperature,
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
