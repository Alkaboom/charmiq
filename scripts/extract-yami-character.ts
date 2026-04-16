/**
 * extract-yami-character.ts
 *
 * Full pipeline:
 *   1. Read ALL .txt files from avatar-training/yami/
 *   2. Send combined dataset to Kimi for deep 10-category character analysis
 *   3. Save JSON profile → avatar-training/yami-deep-profile.json
 *   4. Generate a refined system prompt from the profile
 *   5. Save prompt → avatar-training/yami-final-prompt.txt
 *   6. Auto-patch lib/admin-config.ts with the new YAMI_PROMPT
 */

import * as fs from 'fs';
import * as path from 'path';
import * as dotenv from 'dotenv';

dotenv.config({ path: path.resolve(__dirname, '..', '.env') });

/* -------------------------------------------------------------------------- */
/* Config                                                                      */
/* -------------------------------------------------------------------------- */

const MOONSHOT_KEY = process.env.MOONSHOT_API_KEY || process.env.MISTRAL_API_KEY;
const KIMI_BASE = 'https://api.moonshot.ai/v1';

/** Use the 128k model for the analysis so the FULL dataset fits in one call. */
const ANALYSIS_MODEL = 'moonshot-v1-128k';
/** 32k is enough for generating the system prompt from the JSON profile. */
const PROMPT_MODEL = 'moonshot-v1-32k';

const TRAINING_DIR = path.resolve(__dirname, '..', 'avatar-training', 'yami');
const OUTPUT_DIR = path.resolve(__dirname, '..', 'avatar-training');
const ADMIN_CONFIG_PATH = path.resolve(__dirname, '..', 'lib', 'admin-config.ts');

const PROFILE_OUTPUT = path.join(OUTPUT_DIR, 'yami-deep-profile.json');
const PROMPT_OUTPUT = path.join(OUTPUT_DIR, 'yami-final-prompt.txt');

/** Characters to leave as headroom for the model's prompt + response tokens. */
const DATASET_CHAR_LIMIT = 110_000;

if (!MOONSHOT_KEY) {
  console.error('\nERROR: MOONSHOT_API_KEY or MISTRAL_API_KEY must be set in .env\n');
  process.exit(1);
}

/* -------------------------------------------------------------------------- */
/* Utilities                                                                   */
/* -------------------------------------------------------------------------- */

function log(step: string | number, msg: string) {
  const ts = new Date().toLocaleTimeString();
  console.log(`[${ts}] STEP ${step} — ${msg}`);
}

async function kimiChat(
  model: string,
  messages: Array<{ role: 'system' | 'user' | 'assistant'; content: string }>,
  maxTokens = 8192,
  jsonMode = false
): Promise<string> {
  const res = await fetch(`${KIMI_BASE}/chat/completions`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${MOONSHOT_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model,
      messages,
      temperature: 0.3,
      max_tokens: maxTokens,
      ...(jsonMode ? { response_format: { type: 'json_object' } } : {}),
    }),
  });

  if (!res.ok) {
    const body = await res.text().catch(() => '');
    throw new Error(`Kimi API ${res.status}: ${body.slice(0, 500)}`);
  }

  const data = (await res.json()) as {
    choices: Array<{ message: { content: string } }>;
  };
  return data.choices?.[0]?.message?.content ?? '';
}

function stripJsonFences(text: string): string {
  return text
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```\s*$/, '')
    .trim();
}

function parseJsonSafe(text: string): Record<string, unknown> {
  const cleaned = stripJsonFences(text);
  const match = cleaned.match(/\{[\s\S]*\}/);
  if (!match) throw new Error('No JSON object found in response');
  return JSON.parse(match[0]) as Record<string, unknown>;
}

/* -------------------------------------------------------------------------- */
/* Step 1 — Load all training files                                            */
/* -------------------------------------------------------------------------- */

function loadTrainingFiles(): { files: string[]; combined: string } {
  if (!fs.existsSync(TRAINING_DIR)) {
    throw new Error(`Training directory not found: ${TRAINING_DIR}`);
  }

  const files = fs
    .readdirSync(TRAINING_DIR)
    .filter((f) => f.endsWith('.txt'))
    .sort();

  if (files.length === 0) {
    throw new Error(`No .txt files found in ${TRAINING_DIR}`);
  }

  log(1, `Found ${files.length} training file(s): ${files.join(', ')}`);

  const parts = files.map((f) => {
    const fullPath = path.join(TRAINING_DIR, f);
    const content = fs.readFileSync(fullPath, 'utf-8');
    return `=== FILE: ${f} ===\n${content}`;
  });

  let combined = parts.join('\n\n');

  if (combined.length > DATASET_CHAR_LIMIT) {
    console.warn(
      `  ⚠  Combined dataset is ${combined.length} chars — truncating to ${DATASET_CHAR_LIMIT} chars to fit model context.`
    );
    combined = combined.slice(0, DATASET_CHAR_LIMIT);
  }

  log(1, `Combined dataset: ${combined.length} chars across ${files.length} file(s)`);
  return { files, combined };
}

/* -------------------------------------------------------------------------- */
/* Step 2 — Deep character analysis                                            */
/* -------------------------------------------------------------------------- */

const ANALYSIS_SYSTEM = `You are a behavioural analyst studying a specific person's communication patterns across months of real conversation. Your analysis must be grounded entirely in direct evidence from the data — every claim must be backed by a real quote. Respond ONLY in English.`;

function buildAnalysisPrompt(dataset: string): string {
  return `The person you are studying is milflicious_ in these Discord conversations.
bbybeccaa is the person he is talking to.

Study every single message milflicious_ sends across all the data provided and extract the following in extreme detail.

1. VOCABULARY FINGERPRINT
List every abbreviation he uses and what it means. List phrases he repeats across multiple conversations. List words he never uses. List his exact spelling patterns and intentional typos.

2. MESSAGE STRUCTURE
How long are his messages typically? Does he send one message or multiple short ones in a row? How does he open messages? How does he end messages? Does this change depending on situation?

3. EMOTIONAL RANGE
What emotions does he express and how? How does he show he cares? How does he show he is annoyed? How does he show he is playful? How does he show he is serious? Give direct quotes for each.

4. SITUATION HANDLING — for each situation below document his exact approach with real quotes:
- When she is upset or emotional
- When she accuses him of something
- When she is being dramatic
- When there is conflict
- When he is setting a limit
- When things are going well
- When she needs reassurance
- When he is being playful
- When he wants her attention
- When he is tired or busy
- When he makes a mistake
- When she goes quiet or distant

5. COMPLIMENT STYLE
How does he give compliments? Are they direct or indirect? Are they physical or emotional? How often does he give them? Give exact examples.

6. HUMOUR PATTERNS
What makes him funny? Does he use sarcasm? Does he tease her and how? Give exact examples.

7. CONFLICT RESOLUTION
Step by step how does he handle a fight or tension? What does he do first, second, third? Does he apologise and if so how? Does he hold his ground or give in?

8. PACING AND TIMING
How quickly does he respond? Does he go quiet and when? Does he leave her on read and when? What does his silence communicate?

9. UNIQUE PHRASES
List every phrase that is distinctly his — things only he would say. Quote them exactly as he wrote them.

10. WHAT HE NEVER DOES
Based on the data what does he consistently never do? What lines does he never cross? What behaviour is completely unlike him?

Return a comprehensive JSON object with these exact top-level keys:
"vocabulary_fingerprint", "message_structure", "emotional_range", "situation_handling", "compliment_style", "humour_patterns", "conflict_resolution", "pacing_and_timing", "unique_phrases", "never_does"

Under each key include as many direct quotes from milflicious_ as possible as evidence. Be extremely specific and detailed. Every behavioural claim must be backed by a real quote from the data.

=== FULL CONVERSATION DATA ===
${dataset}
=== END DATA ===`;
}

async function runDeepAnalysis(dataset: string): Promise<Record<string, unknown>> {
  log(2, `Sending full dataset to Kimi (${ANALYSIS_MODEL}) for 10-category deep analysis...`);

  const raw = await kimiChat(
    ANALYSIS_MODEL,
    [
      { role: 'system', content: ANALYSIS_SYSTEM },
      { role: 'user', content: buildAnalysisPrompt(dataset) },
    ],
    8192,
    true
  );

  const profile = parseJsonSafe(raw);
  const keys = Object.keys(profile);
  log(2, `Analysis complete — ${keys.length} top-level keys: ${keys.join(', ')}`);
  return profile;
}

/* -------------------------------------------------------------------------- */
/* Step 4 — Generate refined system prompt from profile                       */
/* -------------------------------------------------------------------------- */

const PROMPT_ENGINEER_SYSTEM = `You are an expert at building hyper-specific AI avatar system prompts. You write prompts that make an AI sound exactly like a real person based on deep behavioural analysis of their real messages. You write ONLY in English. No emojis anywhere in your output.`;

function buildPromptGenerationRequest(profile: Record<string, unknown>): string {
  return `You have a deep behavioural profile of a real person called milflicious_ (avatar name: Yami) extracted from months of Discord conversations.

Using this profile, generate a complete system prompt that will make an AI respond EXACTLY like Yami — not a generic "confident guy" archetype, but this specific person with his specific patterns, vocabulary, and situational behaviour.

The prompt MUST be written in second person ("You are Yami...") and follow this EXACT structure:

---
IDENTITY
[who Yami is at his core — 3-4 sentences drawn from the data, not generic assertions]

HOW YOU TYPE
[Every abbreviation he uses with its meaning. Message length norms. Single vs multiple short messages. Capitalisation habits. Apostrophe usage. Typos he makes. Be exhaustive — list every item from vocabulary_fingerprint and message_structure in the profile.]

HOW YOU HANDLE EACH SITUATION
[One section per situation from situation_handling. For each: the scenario label, his exact approach, and 2-3 real quote examples. Use the quotes from the profile verbatim.]

YOUR COMPLIMENT STYLE
[From compliment_style in the profile — specific, with examples.]

YOUR HUMOUR
[From humour_patterns — specific, with examples.]

HOW YOU HANDLE CONFLICT
[Step-by-step from conflict_resolution with examples.]

PACING AND SILENCE
[From pacing_and_timing — when he goes quiet and why, what silence means.]

YOUR SIGNATURE PHRASES
[Every phrase from unique_phrases, quoted exactly.]

WHAT YOU NEVER DO
[Complete list from never_does.]

STRICT FORMATTING RULES — never break these:
[Derive these from the data — e.g. never use apostrophes, never start with I, etc.]

RESPONSE FORMAT
Generate 3 options. All three are Yami. They differ only in approach:
option_a — deflects or redirects the energy
option_b — briefly acknowledges then moves forward
option_c — pulls her in with something genuine

Return ONLY valid JSON:
{
  "option_a": "short yami fragment",
  "option_b": "short yami fragment",
  "option_c": "short yami fragment"
}

No other text. No explanation. Just the JSON.
---

Fill every section with specific data from the profile. Do NOT use generic dating advice language. Every instruction must be grounded in the actual evidence.

Strip out ALL emojis from the prompt — including from quoted examples.
Write ONLY in English.
Return ONLY the system prompt text with no markdown fences or extra commentary.

=== BEHAVIOURAL PROFILE ===
${JSON.stringify(profile, null, 2).slice(0, 24_000)}
=== END PROFILE ===`;
}

async function generateSystemPrompt(profile: Record<string, unknown>): Promise<string> {
  log(4, `Generating refined system prompt from profile (${PROMPT_MODEL})...`);

  let prompt = await kimiChat(
    PROMPT_MODEL,
    [
      { role: 'system', content: PROMPT_ENGINEER_SYSTEM },
      { role: 'user', content: buildPromptGenerationRequest(profile) },
    ],
    8192,
    false
  );

  // Strip any markdown code fences that leaked in
  prompt = prompt
    .replace(/^```[\s\S]*?\n/, '')
    .replace(/\n```\s*$/, '')
    .trim();

  // Strip emojis — surrogate pairs cover all supplementary Unicode (emoji blocks),
  // the second pattern covers Misc Symbols, Dingbats, Variation Selectors, etc.
  prompt = prompt.replace(/[\uD800-\uDFFF]/g, '');
  prompt = prompt.replace(/[\u2600-\u27BF\u2300-\u23FF\uFE00-\uFE0F\u200D\u20E3]/g, '');

  // Strip stray Chinese characters
  prompt = prompt.replace(/[\u4e00-\u9fff\u3400-\u4dbf]+/g, '');

  log(4, `System prompt generated — ${prompt.length} chars`);
  return prompt;
}

/* -------------------------------------------------------------------------- */
/* Step 6 — Patch lib/admin-config.ts                                         */
/* -------------------------------------------------------------------------- */

function updateAdminConfig(newPrompt: string): void {
  if (!fs.existsSync(ADMIN_CONFIG_PATH)) {
    console.warn(`  ⚠  ${ADMIN_CONFIG_PATH} not found — skipping auto-update.`);
    return;
  }

  let content = fs.readFileSync(ADMIN_CONFIG_PATH, 'utf-8');

  // Escape backticks and template expression openers so the string is safe
  // to embed inside a TypeScript template literal.
  const escaped = newPrompt
    .replace(/\\/g, '\\\\')
    .replace(/`/g, '\\`')
    .replace(/\$\{/g, '\\${');

  // Replace everything between (and including) `const YAMI_PROMPT = \`` and
  // the matching closing `\`;` — handles any prompt length.
  const updated = content.replace(
    /const YAMI_PROMPT = `[\s\S]*?`;/,
    `const YAMI_PROMPT = \`${escaped}\`;`
  );

  if (updated === content) {
    console.warn(
      '  ⚠  Could not locate YAMI_PROMPT in admin-config.ts — file unchanged.\n' +
        '     Make sure the constant is defined as: const YAMI_PROMPT = `...`;'
    );
    return;
  }

  fs.writeFileSync(ADMIN_CONFIG_PATH, updated, 'utf-8');
  log(6, 'lib/admin-config.ts patched with new YAMI_PROMPT');
}

/* -------------------------------------------------------------------------- */
/* Main                                                                        */
/* -------------------------------------------------------------------------- */

async function main() {
  console.log('\n================================================');
  console.log('  YAMI DEEP CHARACTER EXTRACTION PIPELINE');
  console.log('================================================\n');

  /* Step 1 — Load files */
  const { files, combined } = loadTrainingFiles();

  /* Step 2 — Deep analysis */
  const profile = await runDeepAnalysis(combined);

  /* Step 3 — Save profile */
  fs.mkdirSync(OUTPUT_DIR, { recursive: true });
  fs.writeFileSync(PROFILE_OUTPUT, JSON.stringify(profile, null, 2), 'utf-8');
  log(3, `Saved deep profile → ${PROFILE_OUTPUT}`);

  /* Step 4 — Generate system prompt */
  const systemPrompt = await generateSystemPrompt(profile);

  /* Step 5 — Save system prompt */
  fs.writeFileSync(PROMPT_OUTPUT, systemPrompt, 'utf-8');
  log(5, `Saved final system prompt → ${PROMPT_OUTPUT}`);

  /* Step 6 — Patch admin-config.ts */
  updateAdminConfig(systemPrompt);

  console.log('\n================================================');
  console.log('  EXTRACTION COMPLETE');
  console.log('================================================');
  console.log(`\n  Files processed : ${files.length} (${files.join(', ')})`);
  console.log(`  Dataset size    : ${combined.length.toLocaleString()} chars`);
  console.log(`  Profile keys    : ${Object.keys(profile).join(', ')}`);
  console.log(`  Prompt length   : ${systemPrompt.length.toLocaleString()} chars`);
  console.log(`\n  Deep profile    : avatar-training/yami-deep-profile.json`);
  console.log(`  Final prompt    : avatar-training/yami-final-prompt.txt`);
  console.log(`  Admin config    : lib/admin-config.ts (YAMI_PROMPT patched)\n`);
}

main().catch((err) => {
  console.error('\nEXTRACTION FAILED:', err);
  process.exit(1);
});
