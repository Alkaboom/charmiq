/**
 * build-finetune-dataset.ts
 *
 * Parses all avatar-training/yami/*.txt files and produces a clean JSONL
 * fine-tuning dataset at avatar-training/yami-finetune-dataset.jsonl.
 *
 * Each line is a training example in chat-completion format:
 *   { messages: [ {system}, {user: "She said: …"}, {assistant: "…"} ] }
 *
 * Parsing rules:
 *   - Only bbybeccaa → milflicious_ exchanges become training pairs
 *   - Consecutive messages from the same sender are merged into one turn
 *   - Call notifications, {Attachments}, {Reactions}, and voice-note URLs
 *     are stripped before the pair is evaluated
 *   - Third-party senders are ignored entirely
 *   - Duplicate pairs (same user+assistant text) are deduplicated across files
 */

import * as fs from 'fs';
import * as path from 'path';
import * as dotenv from 'dotenv';

dotenv.config({ path: path.resolve(__dirname, '..', '.env') });

/* -------------------------------------------------------------------------- */
/* Paths                                                                       */
/* -------------------------------------------------------------------------- */

const TRAINING_DIR = path.resolve(__dirname, '..', 'avatar-training', 'yami');
const OUTPUT_DIR = path.resolve(__dirname, '..', 'avatar-training');
const OUTPUT_FILE = path.join(OUTPUT_DIR, 'yami-finetune-dataset.jsonl');
const FINAL_PROMPT_FILE = path.join(OUTPUT_DIR, 'yami-final-prompt.txt');
const ADMIN_CONFIG_FILE = path.resolve(__dirname, '..', 'lib', 'admin-config.ts');

/* -------------------------------------------------------------------------- */
/* Known participants                                                           */
/* -------------------------------------------------------------------------- */

/** The avatar whose responses become assistant turns. */
const YAMI_SENDER = 'milflicious_';
/** The girl whose messages become user turns.  The export adds a trailing ".". */
const GIRL_SENDER_RAW = 'bbybeccaa.';
const GIRL_SENDER = 'bbybeccaa';

/* -------------------------------------------------------------------------- */
/* System-prompt loader                                                        */
/* -------------------------------------------------------------------------- */

function loadSystemPrompt(): string {
  // 1 — prefer the polished prompt produced by extract-yami-character.ts
  if (fs.existsSync(FINAL_PROMPT_FILE)) {
    const txt = fs.readFileSync(FINAL_PROMPT_FILE, 'utf-8').trim();
    if (txt.length > 100) {
      console.log(`  System prompt loaded from yami-final-prompt.txt (${txt.length} chars)`);
      return txt;
    }
  }

  // 2 — fall back to extracting YAMI_PROMPT from admin-config.ts
  if (fs.existsSync(ADMIN_CONFIG_FILE)) {
    const src = fs.readFileSync(ADMIN_CONFIG_FILE, 'utf-8');
    const match = src.match(/const YAMI_PROMPT = `([\s\S]*?)`;/);
    if (match && match[1].trim().length > 100) {
      const txt = match[1].trim();
      console.log(`  System prompt extracted from lib/admin-config.ts (${txt.length} chars)`);
      return txt;
    }
  }

  // 3 — last-resort placeholder
  const fallback =
    'You are Yami. You have been trained on real conversation data. ' +
    'Respond exactly as Yami would — short fragments, his vocabulary, his tone.';
  console.warn('  ⚠  Could not find system prompt — using placeholder. Run extract:yami first.');
  return fallback;
}

/* -------------------------------------------------------------------------- */
/* Discord export parser                                                        */
/* -------------------------------------------------------------------------- */

type ParsedMessage = {
  sender: string; // normalised — no trailing "."
  text: string;   // cleaned message text
};

/**
 * Header format: `[DD/MM/YYYY HH:MM] SenderName` (sender may end with ".")
 * We match liberally so dates like 05/04/2025 and times like 10:55 work.
 */
const HEADER_RE = /^\[[\d/]+\s+[\d:]+\]\s+(.+)$/;

/** Lines that are always noise regardless of position. */
function isGlobalNoise(line: string): boolean {
  const t = line.trim();
  return (
    !t ||
    t === '{Attachments}' ||
    t === '{Reactions}' ||
    /^https?:\/\//.test(t) ||
    /^Started a call/.test(t) ||
    /^Guild:|^Channel:|^After:|^Before:/.test(t) ||
    /^={3,}/.test(t)
  );
}

function parseFile(filePath: string): ParsedMessage[] {
  const content = fs.readFileSync(filePath, 'utf-8');
  const lines = content.split('\n');
  const result: ParsedMessage[] = [];

  let currentSender = '';
  let textLines: string[] = [];
  let inNoiseBlock = false; // true after we've seen {Attachments} or {Reactions}

  function flush(): void {
    if (!currentSender) return;
    const text = textLines.join('\n').trim();
    if (text) result.push({ sender: currentSender, text });
    textLines = [];
    currentSender = '';
    inNoiseBlock = false;
  }

  for (const raw of lines) {
    const line = raw; // keep original for content; use .trim() for checks
    const trimmed = line.trim();

    /* ---- header line? ---- */
    const headerMatch = line.match(HEADER_RE);
    if (headerMatch) {
      flush();
      const rawSender = headerMatch[1].trim();

      // Call/system notifications appear as the sender field in some exports
      if (/^Started a call/.test(rawSender)) {
        // skip this whole block — mark with empty sentinel
        currentSender = '';
        continue;
      }

      // Normalise sender: remove trailing "."
      const sender = rawSender.replace(/\.$/, '');

      // Only track the two known participants — skip bots / third parties
      if (sender !== YAMI_SENDER && sender !== GIRL_SENDER) {
        currentSender = ''; // sentinel → content lines ignored
        continue;
      }

      currentSender = sender;
      textLines = [];
      inNoiseBlock = false;
      continue;
    }

    /* ---- content line (belongs to currentSender) ---- */
    if (!currentSender) continue;

    // Entering a noise block means everything that follows (until next header)
    // is metadata — attachments list or reactions list
    if (trimmed === '{Attachments}' || trimmed === '{Reactions}') {
      inNoiseBlock = true;
      continue;
    }
    if (inNoiseBlock) continue;

    // Skip individual noise lines even outside a declared block
    if (isGlobalNoise(line)) continue;

    textLines.push(trimmed);
  }

  flush();
  return result;
}

/* -------------------------------------------------------------------------- */
/* Group consecutive messages from the same sender                             */
/* -------------------------------------------------------------------------- */

type SenderGroup = {
  sender: string;
  lines: string[]; // individual message texts
};

function groupBySender(messages: ParsedMessage[]): SenderGroup[] {
  const groups: SenderGroup[] = [];
  for (const msg of messages) {
    const last = groups[groups.length - 1];
    if (last && last.sender === msg.sender) {
      last.lines.push(msg.text);
    } else {
      groups.push({ sender: msg.sender, lines: [msg.text] });
    }
  }
  return groups;
}

/* -------------------------------------------------------------------------- */
/* Build training pairs                                                         */
/* -------------------------------------------------------------------------- */

type TrainingExample = {
  messages: Array<{ role: string; content: string }>;
};

function buildPairs(
  groups: SenderGroup[],
  systemPrompt: string
): TrainingExample[] {
  const pairs: TrainingExample[] = [];

  for (let i = 0; i + 1 < groups.length; i++) {
    const cur = groups[i];
    const next = groups[i + 1];

    // We only want bbybeccaa → milflicious_ exchanges
    if (cur.sender !== GIRL_SENDER || next.sender !== YAMI_SENDER) continue;

    const userContent = cur.lines.join('\n').trim();
    const assistantContent = next.lines.join('\n').trim();

    // Skip if either side has no usable text after cleaning
    if (!userContent || !assistantContent) continue;

    pairs.push({
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: `She said: ${userContent}` },
        { role: 'assistant', content: assistantContent },
      ],
    });
  }

  return pairs;
}

/* -------------------------------------------------------------------------- */
/* Deduplication                                                                */
/* -------------------------------------------------------------------------- */

function deduplicateKey(pair: TrainingExample): string {
  const u = pair.messages.find((m) => m.role === 'user')?.content ?? '';
  const a = pair.messages.find((m) => m.role === 'assistant')?.content ?? '';
  return `${u}|||${a}`;
}

/* -------------------------------------------------------------------------- */
/* Main                                                                         */
/* -------------------------------------------------------------------------- */

function main(): void {
  console.log('\n================================================');
  console.log('  YAMI FINE-TUNE DATASET BUILDER');
  console.log('================================================\n');

  /* Load training files */
  if (!fs.existsSync(TRAINING_DIR)) {
    console.error(`ERROR: Training directory not found: ${TRAINING_DIR}`);
    process.exit(1);
  }

  const files = fs
    .readdirSync(TRAINING_DIR)
    .filter((f) => f.endsWith('.txt'))
    .sort();

  if (files.length === 0) {
    console.error(`ERROR: No .txt files found in ${TRAINING_DIR}`);
    process.exit(1);
  }

  console.log(`  Found ${files.length} training file(s):`);
  files.forEach((f) => console.log(`    • ${f}`));
  console.log();

  /* Load system prompt */
  const systemPrompt = loadSystemPrompt();
  console.log();

  /* Parse every file and collect pairs */
  const seen = new Set<string>();
  const allPairs: TrainingExample[] = [];
  const statsPerFile: Record<string, number> = {};

  for (const file of files) {
    const fullPath = path.join(TRAINING_DIR, file);
    const messages = parseFile(fullPath);
    const groups = groupBySender(messages);
    const pairs = buildPairs(groups, systemPrompt);

    let added = 0;
    for (const pair of pairs) {
      const key = deduplicateKey(pair);
      if (!seen.has(key)) {
        seen.add(key);
        allPairs.push(pair);
        added++;
      }
    }

    statsPerFile[file] = added;
    console.log(`  ${file}: ${messages.length} messages → ${pairs.length} pairs (${added} unique)`);
  }

  /* Write JSONL */
  fs.mkdirSync(OUTPUT_DIR, { recursive: true });
  const jsonl = allPairs.map((p) => JSON.stringify(p)).join('\n');
  fs.writeFileSync(OUTPUT_FILE, jsonl + '\n', 'utf-8');

  /* Summary */
  console.log('\n================================================');
  console.log('  COMPLETE');
  console.log('================================================');
  console.log(`\n  Total training pairs : ${allPairs.length}`);
  console.log(`  Output file          : avatar-training/yami-finetune-dataset.jsonl`);
  console.log(`\n  Ready for fine-tuning\n`);
}

main();
