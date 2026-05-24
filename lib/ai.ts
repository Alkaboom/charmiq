import 'server-only';

import { getAvatarConfig } from './admin-config';
import { serializeErrorForLog } from './server-errors';

/* -------------------------------------------------------------------------- */
/* Provider: OpenRouter                                                        */
/* -------------------------------------------------------------------------- */

const OPENROUTER_CHAT_URL = 'https://openrouter.ai/api/v1/chat/completions';

const DEFAULT_OPENROUTER_MODEL = 'x-ai/grok-4.3';
/** Vision-capable model on OpenRouter for screenshot analysis. */
const OPENROUTER_VISION_MODEL = 'x-ai/grok-4.3';

function getOpenRouterApiKey(): string {
  const key = process.env.OPENROUTER_API_KEY;
  if (!key?.trim()) {
    throw new Error(
      'OPENROUTER_API_KEY is not configured. Add it to your .env file and restart the dev server.'
    );
  }
  return key.trim();
}

function openRouterHeaders(): Record<string, string> {
  const referer = process.env.NEXT_PUBLIC_SITE_URL?.trim() || 'http://localhost:3000';
  return {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${getOpenRouterApiKey()}`,
    Accept: 'application/json',
    'HTTP-Referer': referer,
    'X-Title': 'CharmIQ',
  };
}

/* ---- Minimal REST types (OpenAI-compatible) ------------------------------ */

type TextPart = { type: 'text'; text: string };
type ImageUrlPart = { type: 'image_url'; image_url: { url: string } };
type ContentPart = TextPart | ImageUrlPart;

type ChatMessage = {
  role: 'system' | 'user' | 'assistant';
  content: string | ContentPart[];
};

type ChatRequestBody = {
  model: string;
  messages: ChatMessage[];
  temperature?: number;
  max_tokens?: number;
  response_format?: { type: 'json_object' | 'text' };
};

type ChatCompletionResponse = {
  choices: Array<{ message: { content: string | null } }>;
};

/* ---- OpenRouter ------------------------------------------------------------ */

async function callOpenRouter(body: ChatRequestBody, timeoutMs = 120_000): Promise<ChatCompletionResponse> {
  const controller = new AbortController();
  const timer = setTimeout(() => {
    controller.abort(new Error(`Request timed out after ${timeoutMs}ms`));
  }, timeoutMs);

  let res: Response;
  let responseText = '';
  try {
    res = await fetch(OPENROUTER_CHAT_URL, {
      method: 'POST',
      headers: openRouterHeaders(),
      body: JSON.stringify(body),
      signal: controller.signal,
    });
    console.log('Response status:', res.status);
    responseText = await res.text();
    console.log('Response body:', responseText);
  } catch (err) {
    console.error('Fetch error:', err);
    const info = serializeErrorForLog(err);
    console.error('[openrouter] fetch threw', {
      url: OPENROUTER_CHAT_URL,
      model: body.model,
      message: info.message,
      cause: info.cause,
    });
    throw new Error(
      `OpenRouter network error: ${info.message}${info.cause ? ` (cause: ${info.cause})` : ''}`
    );
  } finally {
    clearTimeout(timer);
  }

  if (!res.ok) {
    const errBody = responseText;
    console.error('[openrouter] API error', {
      status: res.status,
      model: body.model,
      body: errBody.slice(0, 500),
    });

    if (res.status === 401) {
      throw new Error('AI service key is invalid or expired. Contact support.');
    }
    if (res.status === 429) {
      throw new Error('AI service is busy. Please try again in a moment.');
    }
    if (res.status >= 500) {
      throw new Error('AI service is temporarily unavailable. Please try again shortly.');
    }
    throw new Error(`AI request failed (${res.status}). Please try again.`);
  }

  try {
    return JSON.parse(responseText) as ChatCompletionResponse;
  } catch (e) {
    throw new Error(`OpenRouter response was not valid JSON: ${serializeErrorForLog(e).message}`);
  }
}


/* -------------------------------------------------------------------------- */
/* Exported types & helpers                                                    */
/* -------------------------------------------------------------------------- */

export type ImagePart = {
  base64: string;
  mediaType: 'image/jpeg' | 'image/png' | 'image/webp' | 'image/gif';
};

export type GeneratedResponses = {
  option_a: string;
  option_b: string;
  option_c: string;
  strategy_a: string;
  strategy_b: string;
  strategy_c: string;
};

export type CharacterAnalysis = {
  personality_traits: string;
  communication_style: string;
  tone: string;
  interests: string;
  summary: string;
};

function normalizeBase64(data: string): string {
  const m = data.trim().match(/^data:image\/[a-zA-Z+]+;base64,(.+)$/);
  return m ? m[1]! : data.trim();
}

function getTextFromChoice(content: string | null): string {
  return content ?? '';
}

/* -------------------------------------------------------------------------- */
/* generateResponses                                                            */
/* -------------------------------------------------------------------------- */

export async function generateResponses(
  avatar: string,
  characterContext: string,
  conversationHistory: Array<{ role: string; content: string }>,
  latestMessage: string,
  multimodalImages?: Array<{ base64: string; mimeType: string }>
): Promise<GeneratedResponses> {
  const config = getAvatarConfig(avatar);

  const hasRealExamples = characterContext.includes('=== REAL CONVERSATION EXAMPLES');
  const hasPlaybook = characterContext.includes('=== SITUATIONAL PLAYBOOK');

  let contextInstructions = '';
  if (hasPlaybook && hasRealExamples) {
    contextInstructions = `CRITICAL INSTRUCTIONS:
1. The notes above contain a SITUATIONAL PLAYBOOK showing how this person handles different scenarios and WHY. First, identify which scenario the latest message falls into. Then respond using the exact pattern described for that scenario.
2. The notes also contain REAL CONVERSATION EXAMPLES. Match the writing style, abbreviations, message length, and tone from those examples exactly.
3. If the latest message doesn't fit any documented scenario, pick the closest one and blend it with the general personality.
4. Do NOT sound like an AI. Do NOT be generic. Be situationally aware — respond the way this specific person would in THIS specific situation.\n\n`;
  } else if (hasRealExamples) {
    contextInstructions = `IMPORTANT: The personality notes above contain REAL conversation examples showing exactly how this person texts. You MUST study those examples and replicate the same writing style, abbreviations, message length, and tone. Do NOT sound like an AI. Sound exactly like the real examples.\n\n`;
  } else if (hasPlaybook) {
    contextInstructions = `IMPORTANT: The notes above contain a SITUATIONAL PLAYBOOK. Identify which scenario the latest message matches and respond using that pattern.\n\n`;
  }

  const instruction = `${characterContext}

${contextInstructions}Latest message received: ${latestMessage}

Generate exactly 3 different response options that sound like how this person would actually reply in this specific situation.
Return ONLY valid JSON in this exact format:
{
  "option_a": "response 1",
  "option_b": "response 2",
  "option_c": "response 3"
}`;

  const historyMessages: ChatMessage[] = conversationHistory.map((msg) =>
    msg.role === 'assistant'
      ? { role: 'assistant' as const, content: msg.content }
      : { role: 'user' as const, content: msg.content }
  );

  let userContent: string | ContentPart[];
  if (multimodalImages?.length) {
    const parts: ContentPart[] = [{ type: 'text', text: instruction }];
    for (const img of multimodalImages) {
      parts.push({
        type: 'image_url',
        image_url: { url: `data:${img.mimeType};base64,${normalizeBase64(img.base64)}` },
      });
    }
    userContent = parts;
  } else {
    userContent = instruction;
  }

  const systemMessages: ChatMessage[] = [{ role: 'system', content: config.systemPrompt }];

  if (config.rawDatasets.length > 0) {
    for (const dataset of config.rawDatasets) {
      systemMessages.push({
        role: 'system',
        content: `=== FULL RAW CONVERSATION DATA (study every message from this person — match their exact style, abbreviations, tone, and situational responses) ===\n${dataset}\n=== END RAW DATA ===`,
      });
    }
  }

  const model = config.model || DEFAULT_OPENROUTER_MODEL;

  const response = await callOpenRouter(
    {
      model,
      messages: [...systemMessages, ...historyMessages, { role: 'user', content: userContent }],
      temperature: config.temperature,
      max_tokens: 1000,
      response_format: { type: 'json_object' },
    },
    120_000
  );

  const text = getTextFromChoice(response.choices?.[0]?.message?.content ?? null);
  const jsonMatch = text.match(/\{[\s\S]*\}/);
  if (!jsonMatch) {
    throw new Error('Invalid AI response: no JSON object found');
  }

  const parsed = JSON.parse(jsonMatch[0]) as Record<string, unknown>;
  const option_a = String(parsed.option_a ?? '');
  const option_b = String(parsed.option_b ?? '');
  const option_c = String(parsed.option_c ?? '');
  if (!option_a || !option_b || !option_c) {
    throw new Error('Invalid AI response format: missing response fields');
  }

  return {
    option_a,
    option_b,
    option_c,
    strategy_a: String(parsed.strategy_a ?? 'Deflects or redirects'),
    strategy_b: String(parsed.strategy_b ?? 'Acknowledges then moves forward'),
    strategy_c: String(parsed.strategy_c ?? 'Pulls her in'),
  };
}

/* -------------------------------------------------------------------------- */
/* analyseCharacter                                                            */
/* -------------------------------------------------------------------------- */

const ANALYSIS_PROMPT = (desc: string, platform: string) => `Analyse this person's texting personality and extract insights.

Character description: ${desc}
Platform: ${platform}

Return ONLY valid JSON:
{
  "personality_traits": "description",
  "communication_style": "how they communicate",
  "tone": "their general tone",
  "interests": "topics they enjoy",
  "summary": "2 sentence summary"
}`;

async function analyseCharacterWithVision(
  screenshots: Array<{ base64: string; mimeType: string }>,
  characterDescription: string,
  platform: string
): Promise<CharacterAnalysis> {
  const prompt = ANALYSIS_PROMPT(characterDescription, platform);
  const capped = screenshots.slice(0, 10);

  console.info('[ai] analyseCharacter vision (OpenRouter)', {
    model: OPENROUTER_VISION_MODEL,
    screenshotCount: capped.length,
  });

  const parts: ContentPart[] = [{ type: 'text', text: prompt }];
  for (const s of capped) {
    parts.push({
      type: 'image_url',
      image_url: { url: `data:${s.mimeType};base64,${normalizeBase64(s.base64)}` },
    });
  }

  const response = await callOpenRouter(
    {
      model: OPENROUTER_VISION_MODEL,
      messages: [{ role: 'user', content: parts }],
      temperature: 0.7,
      max_tokens: 2048,
      response_format: { type: 'json_object' },
    },
    180_000
  );

  return parseAnalysisResponse(response);
}

async function analyseCharacterTextOnly(
  characterDescription: string,
  platform: string
): Promise<CharacterAnalysis> {
  const prompt =
    ANALYSIS_PROMPT(characterDescription, platform) +
    '\n\nNote: No screenshots available — base your analysis on the character description above.';

  console.info('[ai] analyseCharacter text-only', { model: DEFAULT_OPENROUTER_MODEL });

  const response = await callOpenRouter(
    {
      model: DEFAULT_OPENROUTER_MODEL,
      messages: [{ role: 'user', content: prompt }],
      temperature: 0.7,
      max_tokens: 2048,
      response_format: { type: 'json_object' },
    },
    60_000
  );

  return parseAnalysisResponse(response);
}

function stripMarkdown(raw: string): string {
  return raw
    .replace(/```json/gi, '')
    .replace(/```/g, '')
    .trim();
}

function parseAnalysisResponse(response: ChatCompletionResponse): CharacterAnalysis {
  const raw = getTextFromChoice(response.choices?.[0]?.message?.content ?? null);
  console.log('[ai] parseAnalysisResponse raw:', raw.slice(0, 500));
  const cleaned = stripMarkdown(raw);
  const jsonMatch = cleaned.match(/\{[\s\S]*\}/);
  if (!jsonMatch) {
    console.error('[ai] analyseCharacter: no JSON in response', { preview: cleaned.slice(0, 400) });
    throw new Error('Invalid AI response: expected JSON object from analysis');
  }
  try {
    return JSON.parse(jsonMatch[0]) as CharacterAnalysis;
  } catch (e) {
    console.error('[ai] analyseCharacter JSON parse failed', serializeErrorForLog(e));
    throw new Error('Failed to parse character analysis from AI response');
  }
}

export async function analyseCharacter(
  screenshots: Array<{ base64: string; mimeType: string }>,
  characterDescription: string,
  platform: string
): Promise<CharacterAnalysis> {
  try {
    return await analyseCharacterWithVision(screenshots, characterDescription, platform);
  } catch (e) {
    const msg = e instanceof Error ? e.message : '';
    const isKeyError = msg.includes('invalid or expired') || msg.includes('API key');
    const isPlanError =
      !isKeyError &&
      (msg.includes('403') || msg.includes('access denied') || msg.includes('404') || msg.includes('does not exist'));

    if (isPlanError) {
      console.warn('[ai] vision path unavailable — falling back to text-only analysis.');
      return await analyseCharacterTextOnly(characterDescription, platform);
    }
    throw e;
  }
}

/* -------------------------------------------------------------------------- */
/* analyseCharacterFromChatLog                                                */
/* -------------------------------------------------------------------------- */

const CHAT_LOG_PROMPT = (characterName: string, desc: string, platform: string, chatLog: string) =>
  `Below is an exported chat log from ${platform}. The character we are training the AI to replicate is "${characterName}".

Character description: ${desc}

Your job is to deeply analyse how "${characterName}" texts so that an AI can later generate responses that sound exactly like them. Read the FULL conversation — both sides — because you need to understand:

1. HOW "${characterName}" WRITES: their vocabulary, abbreviations, slang, capitalisation, punctuation, emoji usage, message length, how they split thoughts across multiple short messages vs long ones.

2. HOW THEY RESPOND TO THE OTHER PERSON: study the back-and-forth. When the other person is emotional, needy, flirty, upset, or asking questions — how does "${characterName}" react? Do they mirror energy, stay cool, deflect, escalate, reassure? What patterns emerge in their response style?

3. RELATIONSHIP DYNAMICS: who leads, who chases, how "${characterName}" handles tension, silence, affection, conflict, and playful moments. What's their push-pull pattern?

4. EMOTIONAL PATTERNS: when are they warm vs cold vs playful vs blunt? What triggers each mode?

5. SIGNATURE PHRASES & HABITS: pet names they use, recurring expressions, how they open/close conversations, how they handle calls, voice notes, availability.

Return ONLY valid JSON:
{
  "personality_traits": "detailed personality description based on their messages and how they handle different situations in conversation",
  "communication_style": "exactly how they write — abbreviations, message splitting, capitalisation, emoji patterns, typical message length, and how their style shifts based on context",
  "tone": "their emotional range and default vibe — when they're warm, when they're cold, when they're playful, when they're blunt",
  "interests": "what they talk about, bring up, or seem drawn to",
  "summary": "3-4 sentence summary capturing this person's complete texting identity and how they interact in romantic/close conversations"
}

=== CHAT LOG START ===
${chatLog.slice(0, 28000)}
=== CHAT LOG END ===`;

export async function analyseCharacterFromChatLog(
  chatLog: string,
  characterName: string,
  characterDescription: string,
  platform: string
): Promise<CharacterAnalysis> {
  const prompt = CHAT_LOG_PROMPT(characterName, characterDescription, platform, chatLog);

  console.info('[ai] analyseCharacterFromChatLog', {
    model: DEFAULT_OPENROUTER_MODEL,
    characterName,
    platform,
    chatLogLength: chatLog.length,
  });

  const response = await callOpenRouter(
    {
      model: DEFAULT_OPENROUTER_MODEL,
      messages: [{ role: 'user', content: prompt }],
      temperature: 0.7,
      max_tokens: 2048,
      response_format: { type: 'json_object' },
    },
    120_000
  );

  return parseAnalysisResponse(response);
}

/* -------------------------------------------------------------------------- */
/* Situational behaviour analysis                                              */
/* -------------------------------------------------------------------------- */

const SITUATIONAL_PROMPT = (characterName: string, chatLog: string) =>
  `Below is a real chat log. Study how "${characterName}" responds in DIFFERENT SITUATIONS.

Your job: identify every distinct type of scenario that happens in this conversation and document EXACTLY how "${characterName}" handles each one. This is a behaviour playbook — not a personality summary.

For each scenario, provide:
- The situation type (what the other person is doing/feeling)
- What "${characterName}" actually does in response (with real quotes from the log)
- WHY they respond that way (the underlying logic/instinct)

Return ONLY valid JSON with this format:
{
  "scenarios": [
    {
      "situation": "short label for the scenario type",
      "trigger": "what the other person does or says that creates this scenario",
      "response_pattern": "exactly how ${characterName} responds — quote real messages",
      "why": "the underlying reason/instinct behind this response style"
    }
  ]
}

Find as many distinct scenarios as you can (aim for 10-20). Include: greetings, playful flirting, when she is upset, when she is needy, when she guilt-trips, when there is conflict, logistics/scheduling, when he is vulnerable, when he is impatient, when she asks about his day, when he initiates, when he stands his ground, when he de-escalates, goodnight/morning patterns, etc.

=== CHAT LOG ===
${chatLog.slice(0, 28000)}
=== END ===`;

type SituationalScenario = {
  situation: string;
  trigger: string;
  response_pattern: string;
  why: string;
};

export async function analyseSituationalBehaviour(
  chatLog: string,
  characterName: string
): Promise<SituationalScenario[]> {
  const prompt = SITUATIONAL_PROMPT(characterName, chatLog);

  console.info('[ai] analyseSituationalBehaviour', {
    model: DEFAULT_OPENROUTER_MODEL,
    characterName,
    chatLogLength: chatLog.length,
  });

  const response = await callOpenRouter(
    {
      model: DEFAULT_OPENROUTER_MODEL,
      messages: [{ role: 'user', content: prompt }],
      temperature: 0.7,
      max_tokens: 4096,
      response_format: { type: 'json_object' },
    },
    120_000
  );

  const raw = getTextFromChoice(response.choices?.[0]?.message?.content ?? null);
  const jsonMatch = stripMarkdown(raw).match(/\{[\s\S]*\}/);
  if (!jsonMatch) {
    console.error('[ai] situational analysis: no JSON', { preview: raw.slice(0, 400) });
    return [];
  }

  try {
    const parsed = JSON.parse(jsonMatch[0]) as { scenarios?: SituationalScenario[] };
    return parsed.scenarios ?? [];
  } catch {
    return [];
  }
}

function formatSituationalPlaybook(scenarios: SituationalScenario[], characterName: string): string {
  if (scenarios.length === 0) return '';

  const lines = scenarios.map(
    (s, i) =>
      `${i + 1}. WHEN: ${s.situation}\n   TRIGGER: ${s.trigger}\n   ${characterName} DOES: ${s.response_pattern}\n   WHY: ${s.why}`
  );

  return `=== SITUATIONAL PLAYBOOK (how ${characterName} handles different scenarios) ===\n${lines.join('\n\n')}\n=== END PLAYBOOK ===`;
}

/** Maps analysis into `characters.personality_notes`. */
export function personalityNotesFromAnalysis(a: CharacterAnalysis): string {
  return [
    `Personality traits: ${a.personality_traits}`,
    `Communication style: ${a.communication_style}`,
    `Tone: ${a.tone}`,
    `Interests: ${a.interests}`,
    `Summary: ${a.summary}`,
  ].join('\n\n');
}

/**
 * Extract real conversation exchanges from a chat log.
 * Returns exchanges where the character's message is shown WITH the preceding
 * message for context (what they were replying to). This gives the AI real
 * examples of stimulus → response patterns, not just isolated messages.
 */
export function extractConversationExamples(
  chatLog: string,
  characterName: string,
  maxExamples = 80
): string {
  const lines = chatLog.split('\n');

  type Msg = { sender: string; text: string };
  const messages: Msg[] = [];
  let current: Msg | null = null;

  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    if (trimmed.startsWith('{Attachments}') || trimmed.startsWith('{Reactions}') || trimmed.startsWith('http')) continue;
    if (trimmed.startsWith('===')) continue;

    const headerMatch = trimmed.match(/^\[(.*?)\]\s+(\S+.*)$/);
    if (headerMatch) {
      const possibleSender = headerMatch[2].trim();
      if (possibleSender === 'Started a call that lasted' || possibleSender.startsWith('Started a call')) continue;

      const senderMatch = trimmed.match(/^\[.*?\]\s+(\S+)\s*$/);
      if (senderMatch) {
        if (current) messages.push(current);
        current = { sender: senderMatch[1], text: '' };
        continue;
      }

      const fullMatch = trimmed.match(/^\[.*?\]\s+(\S+)\s+(.+)$/);
      if (fullMatch) {
        if (current) messages.push(current);
        current = { sender: fullMatch[1], text: '' };
        continue;
      }
    }

    if (current && trimmed && !trimmed.startsWith('[')) {
      if (current.text) current.text += ' ';
      current.text += trimmed;
    }
  }
  if (current) messages.push(current);

  const exchanges: string[] = [];
  for (let i = 0; i < messages.length; i++) {
    const msg = messages[i];
    if (msg.sender === characterName && msg.text.trim()) {
      const prev = i > 0 ? messages[i - 1] : null;
      if (prev && prev.sender !== characterName && prev.text.trim()) {
        exchanges.push(`them: ${prev.text}\n${characterName}: ${msg.text}`);
      } else {
        exchanges.push(`${characterName}: ${msg.text}`);
      }
    }
    if (exchanges.length >= maxExamples) break;
  }

  return exchanges.join('\n---\n');
}

/* -------------------------------------------------------------------------- */
/* analyseScreenshotsComplete — two-step vision + analysis using Grok 4.1    */
/* -------------------------------------------------------------------------- */

export type ScreenshotAnalysis = {
  last_message: string;
  personality: string;
  communication_style: string;
  conversation_context: string;
  tone: string;
};

const EMPTY_ANALYSIS: ScreenshotAnalysis = {
  last_message: '',
  personality: '',
  communication_style: '',
  conversation_context: '',
  tone: '',
};

/**
 * STEP 1 — Image → raw transcript
 * Sends screenshots to Grok vision. Returns a plain-text transcript where
 * every line is prefixed LEFT:, RIGHT:, or SYSTEM:.
 */
async function extractRawTranscript(
  screenshots: Array<{ base64: string; mimeType: string }>
): Promise<string> {
  const capped = screenshots.slice(0, 10);
  const parts: ContentPart[] = [
    {
      type: 'text',
      text: `Read this messaging app screenshot and extract all visible text.

For each message write it exactly as you see it, and note which side of the screen it appears on.

Format each message like this:
LEFT: [message text]
RIGHT: [message text]
SYSTEM: [any date, notification or system text in the centre]

Read every message you can see from top to bottom in order.
Do not summarise. Do not analyse.
Just extract the raw text exactly as it appears.`,
    },
    ...capped.map((s) => ({
      type: 'image_url' as const,
      image_url: { url: `data:${s.mimeType};base64,${normalizeBase64(s.base64)}` },
    })),
  ];

  const response = await callOpenRouter(
    {
      model: OPENROUTER_VISION_MODEL,
      messages: [{ role: 'user', content: parts }],
      temperature: 0.1,
      max_tokens: 1500,
      // Plain text — NOT json_object so Grok doesn't try to format it as JSON
    },
    90_000
  );

  const transcript = getTextFromChoice(response.choices?.[0]?.message?.content ?? null).trim();
  console.log('[ai] Step 1 rawTranscript:\n', transcript.slice(0, 800));
  return transcript;
}

/**
 * STEP 2 — Raw transcript → structured JSON
 * Sends the plain-text transcript (no image) to Grok and extracts
 * last_message, personality, communication_style, conversation_context, tone.
 */
async function analyseTranscript(rawTranscript: string): Promise<ScreenshotAnalysis> {
  const prompt = `You are given a transcript of a text conversation. Each line starts with LEFT, RIGHT, or SYSTEM.

LEFT lines are messages from her.
RIGHT lines are messages from him.
SYSTEM lines are notifications, ignore them completely.

Your job:
1. Find all LEFT messages in order
2. Identify the very last LEFT message
3. Analyse her personality from all her LEFT messages combined
4. Summarise the conversation context and dynamic from all messages

Return ONLY a raw JSON object.
Absolutely no markdown, no backticks, no explanation, no text of any kind before or after the JSON.
Just the JSON object and nothing else.

{"last_message":"exact text of the final LEFT message","personality":"her personality based on how she writes","communication_style":"her texting style and vocabulary patterns","conversation_context":"what has been discussed and what the dynamic is","tone":"overall tone of conversation"}

If there are no LEFT messages at all return this exactly:
{"last_message":"","personality":"","communication_style":"","conversation_context":"","tone":""}

Here is the transcript:
${rawTranscript}`;

  const response = await callOpenRouter(
    {
      model: DEFAULT_OPENROUTER_MODEL,
      messages: [{ role: 'user', content: prompt }],
      temperature: 0.1,
      max_tokens: 600,
      response_format: { type: 'json_object' },
    },
    60_000
  );

  const raw = getTextFromChoice(response.choices?.[0]?.message?.content ?? null);
  console.log('[ai] Step 2 analysis raw response:', raw.slice(0, 600));

  const cleaned = stripMarkdown(raw);
  const jsonMatch = cleaned.match(/\{[\s\S]*\}/);
  if (!jsonMatch) {
    console.warn('[ai] analyseTranscript: no JSON found in response');
    return EMPTY_ANALYSIS;
  }

  try {
    const parsed = JSON.parse(jsonMatch[0]) as Record<string, unknown>;
    const result: ScreenshotAnalysis = {
      last_message: String(parsed.last_message ?? '').trim(),
      personality: String(parsed.personality ?? '').trim(),
      communication_style: String(parsed.communication_style ?? '').trim(),
      conversation_context: String(parsed.conversation_context ?? '').trim(),
      tone: String(parsed.tone ?? '').trim(),
    };
    console.log('[ai] Final parsed result:', result);
    return result;
  } catch (parseErr) {
    console.warn('[ai] analyseTranscript JSON.parse failed:', parseErr, '| cleaned:', cleaned.slice(0, 400));
    return EMPTY_ANALYSIS;
  }
}

/**
 * Two-step screenshot analysis:
 * 1. Vision model reads screenshots → raw LEFT/RIGHT/SYSTEM transcript
 * 2. Text model analyses transcript → structured JSON
 * Never throws — always returns empty fallback on any failure.
 */
export async function analyseScreenshotsComplete(
  screenshots: Array<{ base64: string; mimeType: string }>
): Promise<ScreenshotAnalysis> {
  try {
    const rawTranscript = await extractRawTranscript(screenshots);
    if (!rawTranscript) {
      console.warn('[ai] analyseScreenshotsComplete: empty transcript from Step 1');
      return EMPTY_ANALYSIS;
    }
    return await analyseTranscript(rawTranscript);
  } catch (e) {
    console.warn('[ai] analyseScreenshotsComplete failed — returning empty fallback', e);
    return EMPTY_ANALYSIS;
  }
}

/**
 * Given a raw chat log (text), return the very last message sent by the girl.
 * Returns an empty string if none is found.
 */
export function extractLastMessageFromChatLog(chatLog: string, characterName: string): string {
  try {
    const lines = chatLog
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean);

    for (let i = lines.length - 1; i >= 0; i--) {
      const line = lines[i]!;
      if (/^(\d{1,2}[:/]\d{2}|read|delivered|seen|typing)/i.test(line)) continue;

      const colonMatch = line.match(/^(.+?)[:>]\s+(.+)/);
      if (colonMatch) {
        const speaker = colonMatch[1]!.trim().toLowerCase();
        const msg = colonMatch[2]!.trim();
        if (speaker.includes(characterName.toLowerCase())) return msg;
        if (!/(^you$|^me$|^him$|^guy$)/i.test(speaker) && msg.length > 0) return msg;
      } else if (line.length > 0 && line.length < 500) {
        return line;
      }
    }
    return '';
  } catch {
    return '';
  }
}

/**
 * Build full personality notes that include AI analysis, situational playbook,
 * AND raw conversation examples so the generation model can read real data
 * and understand WHY the character responds differently in each scenario.
 */
export async function buildPersonalityNotes(
  analysis: CharacterAnalysis,
  chatLog: string | null,
  characterName: string
): Promise<string> {
  const analysisPart = personalityNotesFromAnalysis(analysis);

  if (!chatLog) return analysisPart;

  const examples = extractConversationExamples(chatLog, characterName);

  let situationalPart = '';
  try {
    const scenarios = await analyseSituationalBehaviour(chatLog, characterName);
    situationalPart = formatSituationalPlaybook(scenarios, characterName);
    console.info('[train] situational playbook generated', { scenarioCount: scenarios.length });
  } catch (e) {
    console.warn('[train] situational analysis failed, continuing without it', e);
  }

  const parts = [analysisPart];
  if (situationalPart) parts.push(situationalPart);
  if (examples) {
    parts.push(`=== REAL CONVERSATION EXAMPLES (how ${characterName} actually texts) ===\n${examples}\n=== END EXAMPLES ===`);
  }

  return parts.join('\n\n');
}
