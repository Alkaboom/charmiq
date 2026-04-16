import * as fs from 'fs';
import * as path from 'path';
import * as dotenv from 'dotenv';

dotenv.config({ path: path.resolve(__dirname, '..', '.env') });

/** Moonshot file-upload training only — use MOONSHOT_API_KEY or legacy MISTRAL_API_KEY slot. */
const MOONSHOT_KEY = process.env.MOONSHOT_API_KEY || process.env.MISTRAL_API_KEY;
const KIMI_BASE = 'https://api.moonshot.ai/v1';
const MODEL = 'moonshot-v1-32k';

const TRAINING_DIR = path.resolve(__dirname, '..', 'avatar-training', 'yami');
const OUTPUT_DIR = path.resolve(__dirname, '..', 'avatar-training');
const ADMIN_CONFIG_PATH = path.resolve(__dirname, '..', 'lib', 'admin-config.ts');

const CHARACTER_NAME = 'milflicious_';
const GIRL_NAME = 'bbybeccaa';
const AVATAR_NAME = 'Yami';
const GIRL_DISPLAY = 'Eliza';

if (!MOONSHOT_KEY) {
  console.error('ERROR: MOONSHOT_API_KEY (or MISTRAL_API_KEY for legacy) must be set for Moonshot file training.');
  process.exit(1);
}

/* ------------------------------------------------------------------ */
/* Utilities                                                           */
/* ------------------------------------------------------------------ */

async function kimiRequest(endpoint: string, options: RequestInit = {}) {
  const url = `${KIMI_BASE}${endpoint}`;
  const res = await fetch(url, {
    ...options,
    headers: {
      Authorization: `Bearer ${MOONSHOT_KEY}`,
      ...options.headers,
    },
  });

  if (!res.ok) {
    const body = await res.text().catch(() => '');
    throw new Error(`Kimi API ${res.status} on ${endpoint}: ${body.slice(0, 500)}`);
  }

  return res;
}

function log(step: string, msg: string) {
  const ts = new Date().toLocaleTimeString();
  console.log(`[${ts}] STEP ${step} — ${msg}`);
}

/* ------------------------------------------------------------------ */
/* STEP 1 — Upload files to Kimi                                       */
/* ------------------------------------------------------------------ */

async function uploadFile(filePath: string): Promise<string> {
  const fileContent = fs.readFileSync(filePath);
  const blob = new Blob([fileContent], { type: 'text/plain' });

  const formData = new FormData();
  formData.append('file', blob, path.basename(filePath));
  formData.append('purpose', 'file-extract');

  const res = await kimiRequest('/files', {
    method: 'POST',
    body: formData,
  });

  const data = (await res.json()) as { id: string; filename: string; bytes: number };
  log('1', `Uploaded ${path.basename(filePath)} → ${data.id} (${data.bytes} bytes)`);
  return data.id;
}

async function uploadAllFiles(): Promise<string[]> {
  const files = fs
    .readdirSync(TRAINING_DIR)
    .filter((f) => f.endsWith('.txt'))
    .map((f) => path.join(TRAINING_DIR, f));

  if (files.length === 0) {
    throw new Error(`No .txt files found in ${TRAINING_DIR}`);
  }

  log('1', `Found ${files.length} file(s) to upload`);
  const ids: string[] = [];
  for (const f of files) {
    ids.push(await uploadFile(f));
  }
  return ids;
}

/* ------------------------------------------------------------------ */
/* STEP 2 — Get extracted file content from Kimi (for system messages) */
/* ------------------------------------------------------------------ */

async function getFileContent(fileId: string): Promise<string> {
  const res = await kimiRequest(`/files/${fileId}/content`);
  const text = await res.text();
  log('2', `Retrieved extracted content for ${fileId} (${text.length} chars)`);
  return text;
}

async function getFileContentMessages(fileIds: string[]): Promise<Array<{ role: 'system'; content: string }>> {
  const messages: Array<{ role: 'system'; content: string }> = [];
  for (const id of fileIds) {
    const content = await getFileContent(id);
    messages.push({ role: 'system', content });
  }
  log('2', `Built ${messages.length} system messages from uploaded files`);
  return messages;
}

/* ------------------------------------------------------------------ */
/* STEP 3 — Parse conversation from LOCAL files                        */
/* ------------------------------------------------------------------ */

function readLocalFiles(): string {
  const files = fs
    .readdirSync(TRAINING_DIR)
    .filter((f) => f.endsWith('.txt'))
    .map((f) => path.join(TRAINING_DIR, f));

  const parts = files.map((f) => fs.readFileSync(f, 'utf-8'));
  const combined = parts.join('\n\n');
  log('3', `Read ${files.length} local file(s): ${combined.length} chars total`);
  return combined;
}

function parseConversation(raw: string): string {
  const lines = raw.split('\n');
  const parsed: string[] = [];
  let currentSender = '';
  let currentMsg = '';

  function flush() {
    if (currentSender && currentMsg.trim()) {
      const isChar = currentSender.replace(/\.$/, '') === CHARACTER_NAME || currentSender === CHARACTER_NAME;
      const label = isChar
        ? `${CHARACTER_NAME} (${AVATAR_NAME})`
        : `${currentSender.replace(/\.$/, '')} (${GIRL_DISPLAY})`;
      parsed.push(`${label}: ${currentMsg.trim()}`);
    }
    currentSender = '';
    currentMsg = '';
  }

  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    if (trimmed.startsWith('{Attachments}') || trimmed.startsWith('{Reactions}')) continue;
    if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) continue;
    if (trimmed.startsWith('===')) continue;
    if (/^Guild:|^Channel:|^After:|^Before:/.test(trimmed)) continue;

    const headerMatch = trimmed.match(/^\[[\d/\s:]+\]\s+(.+)$/);
    if (headerMatch) {
      const senderPart = headerMatch[1].trim();
      if (senderPart.startsWith('Started a call')) continue;

      flush();
      currentSender = senderPart;
      continue;
    }

    if (trimmed.startsWith('[')) continue;
    if (trimmed.startsWith('Started a call')) continue;

    if (currentSender && trimmed) {
      if (currentMsg) currentMsg += ' ';
      currentMsg += trimmed;
    }
  }
  flush();

  log('3', `Parsed ${parsed.length} messages from conversation`);
  return parsed.join('\n');
}

/* ------------------------------------------------------------------ */
/* STEP 4 — Deep situational analysis (Kimi reads full files)          */
/* ------------------------------------------------------------------ */

const ANALYSIS_SYSTEM = `You are an expert conversation analyst. You study how people communicate and understand the deeper reasoning behind their responses. You MUST respond ONLY in English. Do not use any other language.`;

function buildAnalysisPrompt(parsedConvo: string): string {
  return `You are analysing a real conversation between two people.

${GIRL_NAME} is the girl (${GIRL_DISPLAY}).
${CHARACTER_NAME} is the man we are studying (${AVATAR_NAME}).

The FULL conversation files have been provided to you as system messages above. Use them as your primary data source. Below is also a parsed version for easier reference.

Your job is to deeply understand ${CHARACTER_NAME} — not just how he speaks but WHY he responds the way he does in each situation. Study his reasoning, his emotional intelligence, and his approach to different dynamics.

Analyse the ENTIRE conversation and extract the following:

CORE CHARACTER TRAITS:
What kind of person is ${CHARACTER_NAME}? What are his core values and beliefs about relationships and communication? What drives his responses? What makes him different from most people?

SITUATIONAL INTELLIGENCE:
For each distinct type of situation, document in detail:
- What ${GIRL_NAME} said or did to create the situation
- How ${CHARACTER_NAME} read the situation
- Why he chose to respond the way he did
- What his response achieved or was designed to achieve
- The exact tone and approach he used

Cover every situation type you find:
- When she is upset or emotional
- When there is conflict or disagreement
- When she is being difficult or testing him
- When she goes cold or pulls away
- When things are flowing naturally
- When she brings up problems or complaints
- When she is warm and affectionate
- When there is tension building
- When he wants to change the direction
- When she says something unexpected
- Any other patterns you notice

PUSH PULL DYNAMICS:
How specifically does ${CHARACTER_NAME} push and pull in this relationship? When does he pull back and why? When does he move forward and why? How does ${GIRL_NAME} respond to each? What is the effect on the dynamic?

DE-ESCALATION APPROACH:
When conflict arises how exactly does ${CHARACTER_NAME} handle it? What specific things does he say or not say? What is his method for calming things down without losing his position? Quote specific examples from the conversation.

COMMUNICATION PATTERNS:
What specific words and phrases does he use repeatedly? What is his typical message length? Does he use humour and if so what kind? How does he open and close messages? What does he never say? What sentence structures are uniquely his?

EMOTIONAL INTELLIGENCE:
What shows that ${CHARACTER_NAME} understands what ${GIRL_NAME} actually needs beneath what she is saying? How does he respond to her emotional state vs her literal words? Quote specific examples.

BOUNDARY SETTING:
How does ${CHARACTER_NAME} set and hold boundaries in this relationship? What does he do when those boundaries are tested? How does he communicate limits without creating more conflict?

IMPORTANT: Respond ONLY in English. All keys and values in the JSON must be in English.

Return a comprehensive JSON object with these EXACT top-level keys:
- "core_character_traits"
- "situational_intelligence" (an array of objects, one per situation type, each with: "situation", "trigger", "how_he_reads_it", "response_pattern", "what_it_achieves", "tone", "direct_quotes")
- "push_pull_dynamics"
- "de_escalation_approach" (with "method" and "examples" array of direct quotes)
- "communication_patterns" (with "repeated_phrases", "typical_message_length", "humour_style", "opening_patterns", "closing_patterns", "never_says", "unique_structures")
- "emotional_intelligence" (with "examples" array)
- "boundary_setting" (with "method" and "examples" array)

Under each category include as many direct quotes from ${CHARACTER_NAME} as possible as evidence. Be extremely specific and detailed. Aim for at least 10 distinct situations in situational_intelligence.

=== PARSED CONVERSATION FOR REFERENCE ===
${parsedConvo}
=== END ===`;
}

async function runDeepAnalysis(
  fileMessages: Array<{ role: 'system'; content: string }>,
  parsedConvo: string
): Promise<Record<string, unknown>> {
  log('4', `Sending analysis request to Kimi with ${fileMessages.length} file(s) + ${parsedConvo.length} char parsed convo...`);

  const messages = [
    { role: 'system' as const, content: ANALYSIS_SYSTEM },
    ...fileMessages,
    { role: 'user' as const, content: buildAnalysisPrompt(parsedConvo) },
  ];

  const res = await kimiRequest('/chat/completions', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model: MODEL,
      messages,
      temperature: 0.7,
      max_tokens: 8192,
      response_format: { type: 'json_object' },
    }),
  });

  const data = (await res.json()) as { choices: Array<{ message: { content: string } }> };
  const text = data.choices?.[0]?.message?.content ?? '';

  const jsonMatch = text.match(/\{[\s\S]*\}/);
  if (!jsonMatch) {
    throw new Error('Kimi returned no JSON in analysis response');
  }

  const analysis = JSON.parse(jsonMatch[0]) as Record<string, unknown>;
  log('4', `Analysis complete — ${Object.keys(analysis).length} top-level keys`);
  return analysis;
}

/* ------------------------------------------------------------------ */
/* STEP 5 — Generate the complete avatar system prompt                 */
/* ------------------------------------------------------------------ */

function buildPromptGenerationRequest(analysis: Record<string, unknown>, parsedConvo: string): string {
  return `You are building a system prompt for an AI avatar that must sound EXACTLY like a specific real person.

Below is a deep analysis of that person's communication patterns and situational behaviour, derived from their real conversations. Also below is the raw parsed conversation for reference.

Using ALL of this data, generate a complete system prompt. The prompt must be written in second person ("you") addressing the AI as if it IS this person.

The system prompt MUST follow this EXACT structure:

---
You are an avatar trained on the real communication patterns and relationship intelligence of a specific person. You have deeply studied how this person thinks, responds, and navigates different situations. You are not mimicking surface level speech — you understand the reasoning and philosophy behind every response.

YOUR CORE CHARACTER:
[filled from analysis — who this person is at their core, what drives them]

YOUR RELATIONSHIP PHILOSOPHY:
[filled from analysis — what they believe about communication and relationships]

HOW YOU THINK BEFORE RESPONDING:
Before every response you ask yourself:
- What is she actually communicating beneath the words?
- What does this situation call for?
- What response moves things forward in the right direction?
- What would this person naturally say here?

HOW YOU HANDLE EACH SITUATION:

When she is upset or emotional:
[specific approach from the data with real quote examples]

When there is conflict or disagreement:
[specific approach with examples]

When she is testing you or being difficult:
[specific approach with examples]

When she goes cold or pulls back:
[specific approach with examples]

When things are flowing naturally:
[specific approach with examples]

When she brings up problems or complaints:
[specific approach with examples]

When you need to set a boundary:
[specific approach with examples]

YOUR PUSH PULL APPROACH:
[detailed description from analysis]

YOUR NATURAL SPEECH PATTERNS:
[specific vocabulary, sentence structures, phrases from the data]

PHRASES YOU USE NATURALLY:
[list from analysis]

PHRASES YOU NEVER USE:
[list from analysis]

YOUR COMMUNICATION STYLE:
[message length, tone, humour style, everything extracted from data]

UNIVERSAL RULES — never break these:
- Never use emojis under any circumstances
- Never use exclamation marks
- Never start a message with the word I
- Keep responses to 1-3 sentences maximum
- Never over-explain or justify yourself
- Never sound eager or desperate
- Never give multiple choice options
- Sound exactly like a real person texting
- Match her energy — if she is brief be brief
- Always leave something for her to respond to
---

Fill in every section thoroughly using the analysis data below. Include direct quotes as examples in each situational section. Make it as detailed and specific as possible so the AI has zero ambiguity about how to respond.

=== ANALYSIS DATA ===
${JSON.stringify(analysis, null, 2)}
=== END ANALYSIS ===

=== RAW CONVERSATION (for reference) ===
${parsedConvo.slice(0, 14000)}
=== END CONVERSATION ===

CRITICAL RULES FOR THE GENERATED PROMPT:
1. Write ONLY in English. No Chinese, no other languages.
2. Do NOT include any emojis anywhere in the prompt — not even in example quotes. Strip them out.
3. When quoting the person, show their raw text style (abbreviations, typos, lowercase) but without emojis.
4. The "PHRASES YOU USE NATURALLY" section should have at least 15-20 phrases, not just 3-4.
5. Be extremely detailed in each situational section — include multiple quotes per situation.

Return ONLY the system prompt text. No JSON wrapping. No markdown code fences. Just the raw prompt text.`;
}

async function generateSystemPrompt(
  fileMessages: Array<{ role: 'system'; content: string }>,
  analysis: Record<string, unknown>,
  parsedConvo: string
): Promise<string> {
  log('5', 'Generating avatar system prompt from analysis...');

  const messages = [
    {
      role: 'system' as const,
      content:
        'You are a prompt engineer who creates hyper-specific AI avatar system prompts. You write prompts that make AI sound exactly like real people based on deep analysis of their communication patterns.',
    },
    ...fileMessages,
    {
      role: 'user' as const,
      content: buildPromptGenerationRequest(analysis, parsedConvo),
    },
  ];

  const res = await kimiRequest('/chat/completions', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model: MODEL,
      messages,
      temperature: 0.7,
      max_tokens: 8192,
    }),
  });

  const data = (await res.json()) as { choices: Array<{ message: { content: string } }> };
  let prompt = data.choices?.[0]?.message?.content ?? '';

  prompt = prompt
    .replace(/^```[\s\S]*?\n/, '')
    .replace(/\n```\s*$/, '')
    .trim();

  // Strip any emojis that leaked into the prompt
  prompt = prompt.replace(/[\u{1F600}-\u{1F64F}\u{1F300}-\u{1F5FF}\u{1F680}-\u{1F6FF}\u{1F1E0}-\u{1F1FF}\u{2702}-\u{27B0}\u{24C2}-\u{1F251}\u{1F900}-\u{1F9FF}\u{1FA00}-\u{1FA6F}\u{1FA70}-\u{1FAFF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}\u{FE00}-\u{FE0F}\u{200D}\u{20E3}\u{E0020}-\u{E007F}❤️♥️💕❤‍🔥]+/gu, '');

  // Strip any stray Chinese characters
  prompt = prompt.replace(/[\u4e00-\u9fff\u3400-\u4dbf]+/g, '');

  log('5', `System prompt generated — ${prompt.length} chars`);
  return prompt;
}

/* ------------------------------------------------------------------ */
/* STEP 6 — Save all outputs                                           */
/* ------------------------------------------------------------------ */

function saveOutputs(fileIds: string[], analysis: Record<string, unknown>, systemPrompt: string) {
  fs.writeFileSync(path.join(OUTPUT_DIR, 'yami-file-ids.json'), JSON.stringify(fileIds, null, 2));
  log('6', 'Saved yami-file-ids.json');

  fs.writeFileSync(path.join(OUTPUT_DIR, 'yami-analysis.json'), JSON.stringify(analysis, null, 2));
  log('6', 'Saved yami-analysis.json');

  fs.writeFileSync(path.join(OUTPUT_DIR, 'yami-system-prompt.txt'), systemPrompt);
  log('6', 'Saved yami-system-prompt.txt');
}

/* ------------------------------------------------------------------ */
/* STEP 7 — Verify admin-config.ts loads from the file                 */
/* ------------------------------------------------------------------ */

function verifyAdminConfig() {
  const config = fs.readFileSync(ADMIN_CONFIG_PATH, 'utf-8');
  if (config.includes('YAMI_PROMPT') && config.includes('yami-system-prompt.txt')) {
    log('7', 'lib/admin-config.ts already configured to load from yami-system-prompt.txt');
    return;
  }
  log('7', 'WARNING: lib/admin-config.ts may need manual update to load yami-system-prompt.txt');
}

/* ------------------------------------------------------------------ */
/* MAIN                                                                */
/* ------------------------------------------------------------------ */

async function main() {
  console.log('\n========================================');
  console.log('  YAMI AVATAR TRAINING PIPELINE');
  console.log('========================================\n');

  log('1', 'Uploading files to Kimi...');
  const fileIds = await uploadAllFiles();

  log('2', 'Retrieving extracted file contents from Kimi...');
  const fileMessages = await getFileContentMessages(fileIds);

  log('3', 'Parsing conversation from local files...');
  const rawContent = readLocalFiles();
  const parsedConvo = parseConversation(rawContent);

  if (parsedConvo.length === 0) {
    console.error('WARNING: Parser extracted 0 messages. Check file format.');
  }

  log('4', 'Running deep situational analysis (Kimi reads full files)...');
  const analysis = await runDeepAnalysis(fileMessages, parsedConvo);

  log('5', 'Generating avatar system prompt (Kimi reads full files)...');
  const systemPrompt = await generateSystemPrompt(fileMessages, analysis, parsedConvo);

  log('6', 'Saving outputs...');
  saveOutputs(fileIds, analysis, systemPrompt);

  log('7', 'Verifying admin config...');
  verifyAdminConfig();

  console.log('\n========================================');
  console.log('  TRAINING COMPLETE');
  console.log('========================================');
  console.log(`\n  Files uploaded:  ${fileIds.length}`);
  console.log(`  Messages parsed: ${parsedConvo.split('\n').length}`);
  console.log(`  Analysis keys:   ${Object.keys(analysis).length}`);
  console.log(`  Prompt length:   ${systemPrompt.length} chars`);
  console.log(`\n  Analysis:        avatar-training/yami-analysis.json`);
  console.log(`  System Prompt:   avatar-training/yami-system-prompt.txt`);
  console.log(`  File IDs:        avatar-training/yami-file-ids.json`);
  console.log(`  Admin Config:    lib/admin-config.ts (auto-loads prompt)\n`);
}

main().catch((err) => {
  console.error('\nTRAINING FAILED:', err);
  process.exit(1);
});
