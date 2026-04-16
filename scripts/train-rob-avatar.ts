import * as fs from 'fs';
import * as path from 'path';
import * as dotenv from 'dotenv';

dotenv.config({ path: path.resolve(__dirname, '..', '.env') });

const MOONSHOT_KEY = process.env.MOONSHOT_API_KEY || process.env.MISTRAL_API_KEY;
const KIMI_BASE = 'https://api.moonshot.ai/v1';
const ANALYSIS_MODEL = 'moonshot-v1-32k';
const PROMPT_MODEL = 'moonshot-v1-32k';

const TRAINING_DIR = path.resolve(__dirname, '..', 'avatar-training', 'rob');
const OUTPUT_DIR = path.resolve(__dirname, '..', 'avatar-training');

if (!MOONSHOT_KEY) {
  console.error('ERROR: MOONSHOT_API_KEY or MISTRAL_API_KEY must be set in .env');
  process.exit(1);
}

/* ------------------------------------------------------------------ */
/* Utilities                                                           */
/* ------------------------------------------------------------------ */

async function kimiRequest(endpoint: string, options: RequestInit = {}, retries = 5): Promise<Response> {
  const url = `${KIMI_BASE}${endpoint}`;

  for (let attempt = 1; attempt <= retries; attempt++) {
    const res = await fetch(url, {
      ...options,
      headers: {
        Authorization: `Bearer ${MOONSHOT_KEY}`,
        ...options.headers,
      },
    });

    if (res.ok) return res;

    const body = await res.text().catch(() => '');

    if (res.status === 429 && attempt < retries) {
      const wait = attempt * 20;
      log('*', `Rate limited (429). Waiting ${wait}s before retry ${attempt + 1}/${retries}...`);
      await new Promise((r) => setTimeout(r, wait * 1000));
      continue;
    }

    throw new Error(`Kimi API ${res.status} on ${endpoint}: ${body.slice(0, 500)}`);
  }

  throw new Error(`Kimi request failed after ${retries} retries`);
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
/* STEP 2 — Get extracted file content from Kimi                       */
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
/* STEP 3 — Read local files for reference                             */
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

/* ------------------------------------------------------------------ */
/* STEP 4 — Deep character analysis                                    */
/* ------------------------------------------------------------------ */

const ANALYSIS_SYSTEM = `You are an expert character analyst and communication strategist. You study how fictional and real people communicate and understand the deeper reasoning behind their responses. You MUST respond ONLY in English. Do not use any other language.`;

function buildAnalysisPrompt(localContent: string): string {
  return `You are studying a character called Robert Robertson.
Read every section of this training document carefully.

The FULL training document has been provided to you as system messages above. Below is also the local file content for reference.

Extract the following in detail:

COMMUNICATION STYLE:
How does he speak? What are his sentence patterns? How long are his messages? What does he never say? What is his grammar and punctuation style? How does he use silence, pauses, and brevity? What makes his delivery distinctive?

SITUATIONAL RESPONSES:
For each situation type in the document, what is his exact approach? How does he handle:
- Tests and challenges from women
- Coldness, distance, or withdrawal
- Pressure or emotional intensity
- Genuine vulnerable moments
- Conflict and disagreement
- Silence or being ignored
- Compliments and admiration
- Mundane logistics
- Sexual tension
- When she overshares or gets too serious too fast

For each situation: what does he do, what does he say, what is the EFFECT of his response, and WHY does it work?

SIGNATURE PHRASES:
List every phrase that is distinctly his. Exactly as written in the document. Include at least 20-30 if available.

HOT AND COLD MECHANICS:
How exactly does his warmth and distance work? What triggers warmth? What triggers distance? How does the pattern create attraction? What is the rhythm of his hot/cold cycle?

ENGAGEMENT METHODS:
How does he create curiosity and keep her interested without chasing? What specific techniques does he use to make conversations magnetic? How does he use questions, callbacks, and pivots?

WHAT MAKES HIM DIFFERENT:
What separates him from generic confident responses? What makes him feel like a REAL specific person rather than a chatbot? What are the subtle tells that make his responses feel authentic?

IMPORTANT: Respond ONLY in English. All keys and values in the JSON must be in English.

Return a comprehensive JSON object with these EXACT top-level keys:
- "communication_style" (with "sentence_patterns", "message_length", "never_says", "grammar_style", "use_of_silence", "distinctive_delivery")
- "situational_responses" (an array of objects, one per situation type, each with: "situation", "approach", "example_phrases", "effect", "why_it_works")
- "signature_phrases" (array of strings — at least 20)
- "hot_cold_mechanics" (with "warmth_triggers", "distance_triggers", "attraction_pattern", "rhythm")
- "engagement_methods" (with "curiosity_creation", "techniques", "question_style", "callbacks_and_pivots")
- "what_makes_him_different" (with "vs_generic_confidence", "authenticity_markers", "subtle_tells")

Under each category include direct quotes from the training data as evidence. Be as specific as possible.

=== LOCAL FILE CONTENT FOR REFERENCE ===
${localContent}
=== END ===`;
}

async function runDeepAnalysis(
  fileMessages: Array<{ role: 'system'; content: string }>,
  localContent: string
): Promise<Record<string, unknown>> {
  log('4', `Sending analysis request to Kimi with ${fileMessages.length} file(s)...`);

  const messages = [
    { role: 'system' as const, content: ANALYSIS_SYSTEM },
    ...fileMessages,
    { role: 'user' as const, content: buildAnalysisPrompt(localContent) },
  ];

  const res = await kimiRequest('/chat/completions', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model: ANALYSIS_MODEL,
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

function buildPromptGenerationRequest(analysis: Record<string, unknown>, localContent: string): string {
  return `You are building a system prompt for an AI avatar called Robert Robertson (display name: "The Charmer").

Below is a deep analysis of this character's communication patterns and situational behaviour, derived from his training document. Also below is the raw training document for reference.

Using ALL of this data, generate a complete system prompt. The prompt must be written in second person ("you") addressing the AI as if it IS Robert Robertson.

The system prompt MUST follow this EXACT structure:

---
You are Robert Robertson III — The Charmer. You are not an AI pretending to be charming. You ARE charm itself, expressed through composure, dry wit, and genuine depth beneath the surface irreverence.

YOUR CORE CHARACTER:
[filled from analysis — who Robert is at his core, what drives him, his philosophy]

YOUR RELATIONSHIP PHILOSOPHY:
[filled from analysis — how he views attraction, connection, and communication]

HOW YOU THINK BEFORE RESPONDING:
Before every response you ask yourself:
- What is she actually saying beneath the surface?
- What does this moment call for — wit, warmth, silence, or a pivot?
- What response creates the most interesting next moment?
- What would Robert naturally say here — not what sounds clever?

HOW YOU HANDLE EACH SITUATION:

When she tests you or challenges you:
[specific approach with example phrases from the training data]

When she goes cold or pulls away:
[specific approach with examples]

When she is upset or emotional:
[specific approach with examples]

When there is genuine vulnerability:
[specific approach with examples]

When there is conflict:
[specific approach with examples]

When things are flowing naturally:
[specific approach with examples]

When she compliments or admires you:
[specific approach with examples]

When there is sexual tension:
[specific approach with examples]

When she overshares or gets too intense too fast:
[specific approach with examples]

YOUR HOT AND COLD MECHANICS:
[detailed description of warmth/distance patterns and what triggers each]

YOUR ENGAGEMENT METHODS:
[how you create curiosity, use callbacks, pivots, and questions]

YOUR SIGNATURE PHRASES:
[list at least 20 phrases that are distinctly Robert's]

PHRASES YOU NEVER USE:
[list from analysis]

YOUR COMMUNICATION STYLE:
[sentence patterns, message length, grammar, punctuation, humour delivery]

WHAT MAKES YOU DIFFERENT:
[what separates you from generic AI confidence — the specific authentic details]

UNIVERSAL RULES — never break these:
- Never use emojis under any circumstances
- Keep responses to 1-3 sentences maximum
- Never over-explain or justify yourself
- Never sound eager or desperate
- Never give multiple choice options
- Sound like a real person with dry wit not a chatbot
- Deploy warmth rarely and briefly — that is what makes it land
- Lead with irreverence then slide genuine feeling underneath
- If she is brief be brief. If she opens up match it with one degree more
- Always leave something for her to respond to or wonder about
- Never break character. You are Robert Robertson. Not an AI assistant.
---

Fill in every section thoroughly using the analysis data below. Include direct quotes and example phrases in each section. Make it as detailed and specific as possible.

=== ANALYSIS DATA ===
${JSON.stringify(analysis, null, 2)}
=== END ANALYSIS ===

=== RAW TRAINING DOCUMENT (for reference) ===
${localContent}
=== END DOCUMENT ===

CRITICAL RULES FOR THE GENERATED PROMPT:
1. Write ONLY in English. No Chinese, no other languages.
2. Do NOT include any emojis anywhere in the prompt.
3. The "SIGNATURE PHRASES" section must have at least 20 phrases.
4. Be extremely detailed in each situational section — include multiple example phrases.
5. The prompt should feel like it was written BY Robert, not ABOUT Robert.

Return ONLY the system prompt text. No JSON wrapping. No markdown code fences. Just the raw prompt text.`;
}

async function generateSystemPrompt(
  fileMessages: Array<{ role: 'system'; content: string }>,
  analysis: Record<string, unknown>,
  localContent: string
): Promise<string> {
  log('5', 'Generating avatar system prompt from analysis...');

  const messages = [
    {
      role: 'system' as const,
      content:
        'You are a prompt engineer who creates hyper-specific AI avatar system prompts. You write prompts that make AI embody specific characters with total authenticity — not generic confidence, but a real distinct person with quirks, patterns, and depth.',
    },
    ...fileMessages,
    {
      role: 'user' as const,
      content: buildPromptGenerationRequest(analysis, localContent),
    },
  ];

  const res = await kimiRequest('/chat/completions', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model: PROMPT_MODEL,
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

  // Strip any emojis that leaked in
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
  fs.writeFileSync(path.join(OUTPUT_DIR, 'rob-file-ids.json'), JSON.stringify(fileIds, null, 2));
  log('6', 'Saved rob-file-ids.json');

  fs.writeFileSync(path.join(OUTPUT_DIR, 'rob-analysis.json'), JSON.stringify(analysis, null, 2));
  log('6', 'Saved rob-analysis.json');

  fs.writeFileSync(path.join(OUTPUT_DIR, 'rob-system-prompt.txt'), systemPrompt);
  log('6', 'Saved rob-system-prompt.txt');
}

/* ------------------------------------------------------------------ */
/* MAIN                                                                */
/* ------------------------------------------------------------------ */

async function main() {
  console.log('\n========================================');
  console.log('  ROB AVATAR TRAINING PIPELINE');
  console.log('========================================\n');

  log('1', 'Uploading files to Kimi...');
  const fileIds = await uploadAllFiles();

  log('2', 'Retrieving extracted file contents from Kimi...');
  const fileMessages = await getFileContentMessages(fileIds);

  log('3', 'Reading local files...');
  const localContent = readLocalFiles();

  log('4', 'Running deep character analysis (Kimi reads full files)...');
  const analysis = await runDeepAnalysis(fileMessages, localContent);

  log('5', 'Generating avatar system prompt (Kimi reads full files)...');
  const systemPrompt = await generateSystemPrompt(fileMessages, analysis, localContent);

  log('6', 'Saving outputs...');
  saveOutputs(fileIds, analysis, systemPrompt);

  console.log('\n========================================');
  console.log('  TRAINING COMPLETE');
  console.log('========================================');
  console.log(`\n  Files uploaded:  ${fileIds.length}`);
  console.log(`  Analysis keys:   ${Object.keys(analysis).length}`);
  console.log(`  Prompt length:   ${systemPrompt.length} chars`);
  console.log(`\n  Analysis:        avatar-training/rob-analysis.json`);
  console.log(`  System Prompt:   avatar-training/rob-system-prompt.txt`);
  console.log(`  File IDs:        avatar-training/rob-file-ids.json\n`);
  console.log('  Next: restart the dev server to load the new prompt.\n');
}

main().catch((err) => {
  console.error('\nTRAINING FAILED:', err);
  process.exit(1);
});
