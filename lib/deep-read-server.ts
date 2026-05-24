import 'server-only';

import { normalizeDeepReadAnalysis } from '@/lib/deep-read-normalize';
import type { DeepReadAnalysis } from '@/types/deep-read';

export { normalizeDeepReadAnalysis } from '@/lib/deep-read-normalize';

const OPENROUTER_URL = 'https://openrouter.ai/api/v1/chat/completions';
const VISION_MODEL = 'x-ai/grok-vision-beta';
const CHAT_MODEL = 'x-ai/grok-4.3';

function apiKey(): string {
  const key = process.env.OPENROUTER_API_KEY?.trim();
  if (!key) throw new Error('OPENROUTER_API_KEY is not configured.');
  return key;
}

function headers(): Record<string, string> {
  const referer = process.env.NEXT_PUBLIC_SITE_URL?.trim() || 'http://localhost:3000';
  return {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${apiKey()}`,
    Accept: 'application/json',
    'HTTP-Referer': referer,
    'X-Title': 'CharmIQ',
  };
}

function parseJsonContent(content: string): unknown {
  const trimmed = content.trim();
  const fence = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  return JSON.parse(fence ? fence[1].trim() : trimmed);
}

function normalizeBase64(b64: string): string {
  const i = b64.indexOf('base64,');
  return i >= 0 ? b64.slice(i + 7) : b64;
}

export async function analyzeDeepReadScreenshots(
  screenshots: Array<{ base64: string; mimeType: string }>,
  systemPrompt: string,
  userPrompt: string,
): Promise<DeepReadAnalysis> {
  const images = screenshots.slice(0, 5).map((s) => ({
    type: 'image_url' as const,
    image_url: { url: `data:${s.mimeType || 'image/jpeg'};base64,${normalizeBase64(s.base64)}` },
  }));

  async function callOnce(temp: number): Promise<DeepReadAnalysis> {
    const res = await fetch(OPENROUTER_URL, {
      method: 'POST',
      headers: headers(),
      body: JSON.stringify({
        model: VISION_MODEL,
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: [{ type: 'text', text: userPrompt }, ...images] },
        ],
        temperature: temp,
        max_tokens: 4096,
        response_format: { type: 'json_object' },
      }),
      signal: AbortSignal.timeout(180_000),
    });

    if (!res.ok) {
      const errText = await res.text();
      throw new Error(`Deep Read vision failed (${res.status}): ${errText.slice(0, 300)}`);
    }

    const data = (await res.json()) as { choices?: Array<{ message?: { content?: string | null } }> };
    const content = data.choices?.[0]?.message?.content;
    if (!content) throw new Error('Empty Deep Read response');
    return normalizeDeepReadAnalysis(parseJsonContent(content));
  }

  try {
    return await callOnce(0.7);
  } catch {
    return await callOnce(0.4);
  }
}

export async function callCharmChat(
  systemPrompt: string,
  messages: Array<{ role: 'user' | 'assistant'; content: string }>,
): Promise<string> {
  const res = await fetch(OPENROUTER_URL, {
    method: 'POST',
    headers: headers(),
    body: JSON.stringify({
      model: CHAT_MODEL,
      messages: [{ role: 'system', content: systemPrompt }, ...messages],
      temperature: 0.85,
      max_tokens: 800,
    }),
    signal: AbortSignal.timeout(90_000),
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Charm chat failed (${res.status}): ${errText.slice(0, 200)}`);
  }

  const data = (await res.json()) as { choices?: Array<{ message?: { content?: string | null } }> };
  const reply = data.choices?.[0]?.message?.content?.trim();
  if (!reply) throw new Error('Empty Charm reply');
  return reply;
}
