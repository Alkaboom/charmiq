import { NextResponse } from 'next/server';

import { createClient } from '@/lib/supabase/server';
import { trackAiPaywall, trackAiSuccess } from '@/lib/analytics';
import { checkDailyResponseUsage, incrementResponseUsage } from '@/lib/usage';

const OPENROUTER_CHAT_URL = 'https://openrouter.ai/api/v1/chat/completions';

export async function POST(request: Request) {
  try {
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
      return NextResponse.json({ error: 'At least one screenshot is required' }, { status: 400 });
    }

    const usage = await checkDailyResponseUsage(user.id, user.email);
    if (!usage.allowed) {
      trackAiPaywall(user.id, 'icebreaker');
      return NextResponse.json(
        { error: 'No credits remaining. Subscribe to keep generating.', code: 'PAYWALL', usage },
        { status: 402 },
      );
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
        model: 'x-ai/grok-4.3',
        messages: [
          {
            role: 'user',
            content: [
              ...imageParts,
              {
                type: 'text',
                text: 'Look at this conversation screenshot. It has gone cold — there has been no response or the energy died. Generate exactly 3 natural, smooth icebreaker messages to restart this conversation without sounding desperate or weird. Reference something specific from the conversation where possible. Number them 1, 2, 3. Return only the three icebreakers, nothing else.',
              },
            ],
          },
        ],
        max_tokens: 400,
        temperature: 0.9,
      }),
    });

    if (!res.ok) {
      const err = await res.text();
      console.error('[icebreaker] AI error', err);
      return NextResponse.json({ error: 'AI request failed' }, { status: 502 });
    }

    const data = (await res.json()) as { choices?: { message?: { content?: string } }[] };
    const raw = data.choices?.[0]?.message?.content?.trim() ?? '';

    // Track usage - properly await and log errors
    try {
      await incrementResponseUsage(user.id, user.email);
      await trackAiSuccess(user.id, 'icebreaker');
    } catch (usageErr) {
      console.error('[icebreaker] Failed to increment usage:', usageErr);
    }

    const lines = raw
      .split('\n')
      .map((l) => l.replace(/^\d+[\.\)]\s*/, '').trim())
      .filter(Boolean)
      .slice(0, 3);

    return NextResponse.json({ lines });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Something went wrong';
    console.error('[icebreaker] Error:', message);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
