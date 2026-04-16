/**
 * Smoke test: one OpenRouter chat completion (same URL/headers/model as lib/ai.ts).
 * Cannot import lib/ai.ts here (server-only). Run: npx tsx scripts/test-openrouter-generate.ts
 */
import * as path from 'path';
import * as dotenv from 'dotenv';

dotenv.config({ path: path.resolve(__dirname, '..', '.env') });

const OPENROUTER_URL = 'https://openrouter.ai/api/v1/chat/completions';
const MODEL = 'x-ai/grok-4.1-fast';

async function main() {
  const key = process.env.OPENROUTER_API_KEY?.trim();
  if (!key) {
    console.error('OPENROUTER_API_KEY missing');
    process.exit(1);
  }

  const referer = process.env.NEXT_PUBLIC_SITE_URL?.trim() || 'http://localhost:3000';

  const res = await fetch(OPENROUTER_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${key}`,
      Accept: 'application/json',
      'HTTP-Referer': referer,
      'X-Title': 'CharmIQ',
    },
    body: JSON.stringify({
      model: MODEL,
      messages: [
        { role: 'system', content: 'Reply only with valid JSON: {"option_a":"a","option_b":"b","option_c":"c"}' },
        { role: 'user', content: 'She said: wyd. Give 3 short reply options as JSON keys option_a option_b option_c.' },
      ],
      temperature: 0.7,
      max_tokens: 500,
      response_format: { type: 'json_object' },
    }),
  });

  const text = await res.text();
  if (!res.ok) {
    console.error('OpenRouter error', res.status, text.slice(0, 500));
    process.exit(1);
  }

  const data = JSON.parse(text) as { choices?: Array<{ message?: { content?: string } }> };
  const content = data.choices?.[0]?.message?.content ?? '';
  console.log('OK — OpenRouter returned JSON content:');
  console.log(content);
}

main().catch((e) => {
  console.error('FAILED:', e);
  process.exit(1);
});
