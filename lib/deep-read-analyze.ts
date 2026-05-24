import 'server-only';

import {
  buildDeepReadUserPrompt,
  getDeepReadSystemPrompt,
} from '@/lib/charm-prompt';
import { sanitizeCharmText } from '@/lib/charm-text';
import { appendInterestEntry, normalizeInterestHistory } from '@/lib/deep-read-interest';
import { normalizeDeepReadAnalysis } from '@/lib/deep-read-normalize';
import {
  loadScreenshotsForVision,
  mergeScreenshotPaths,
  type ImagePayload,
  uploadScreenshotBatch,
} from '@/lib/deep-read-storage';
import { readSessionMeta, withSessionMeta } from '@/lib/deep-read-ui';
import type { SupabaseClient } from '@supabase/supabase-js';
import type { CharmMessage, DeepReadAnalysis, DeepReadRecord, InterestHistoryEntry } from '@/types/deep-read';

const OPENROUTER_URL = 'https://openrouter.ai/api/v1/chat/completions';
const MODEL = 'x-ai/grok-4.3';

function parseJsonContent(content: string): unknown {
  const trimmed = content.trim();
  const fence = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  return JSON.parse(fence ? fence[1].trim() : trimmed);
}

async function analyzeWithVision(
  screenshots: ImagePayload[],
  systemPrompt: string,
  userPrompt: string,
): Promise<DeepReadAnalysis> {
  const imageParts = screenshots.slice(0, 10).map((s) => ({
    type: 'image_url' as const,
    image_url: {
      url: `data:${s.mimeType || 'image/jpeg'};base64,${s.base64}`,
    },
  }));

  const res = await fetch(OPENROUTER_URL, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${process.env.OPENROUTER_API_KEY}`,
      'Content-Type': 'application/json',
      'HTTP-Referer': 'https://charmiqapp.online',
      'X-Title': 'CharmIQ',
    },
    body: JSON.stringify({
      model: MODEL,
      messages: [
        { role: 'system', content: systemPrompt },
        {
          role: 'user',
          content: [{ type: 'text', text: userPrompt }, ...imageParts],
        },
      ],
      max_tokens: 4000,
    }),
    signal: AbortSignal.timeout(180_000),
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`HTTP ${res.status}: ${errText.slice(0, 400)}`);
  }

  const data = (await res.json()) as { choices?: Array<{ message?: { content?: string | null } }> };
  const content = data.choices?.[0]?.message?.content;
  if (!content) throw new Error('Empty response content');

  return normalizeDeepReadAnalysis(parseJsonContent(content));
}

export type AnalyzeDeepReadInput = {
  supabase: SupabaseClient;
  userId: string;
  deepReadId: string;
  customName: string;
  platform: string;
  newScreenshots: ImagePayload[];
  tags?: string[];
  existing?: Record<string, unknown> | null;
  preserveCharmMessages?: boolean;
  userMessage?: string;
};

export type AnalyzeDeepReadResult = {
  analysis: DeepReadAnalysis;
  screenshot_urls: string[];
  interest_history: InterestHistoryEntry[];
  previous_score: number | null;
  charm_messages: CharmMessage[];
};

export async function runDeepReadAnalysis(input: AnalyzeDeepReadInput): Promise<AnalyzeDeepReadResult> {
  const {
    supabase,
    userId,
    deepReadId,
    customName,
    platform,
    newScreenshots,
    tags = [],
    existing,
    preserveCharmMessages = true,
    userMessage,
  } = input;

  const existingPaths = (existing?.screenshot_urls as string[]) ?? [];
  const uploadedPaths =
    newScreenshots.length > 0
      ? await uploadScreenshotBatch(supabase, userId, deepReadId, newScreenshots)
      : [];

  const allPaths = mergeScreenshotPaths(existingPaths, uploadedPaths);
  const visionImages = await loadScreenshotsForVision(supabase, allPaths, newScreenshots);

  if (visionImages.length < 1) {
    throw new Error('No screenshots available for analysis');
  }

  const tagList = [...tags];
  if (userMessage?.trim()) {
    tagList.push(`User note with new screenshots: ${userMessage.trim()}`);
  }
  if (allPaths.length > newScreenshots.length) {
    tagList.push(
      `This is a re-read with ${allPaths.length} total screenshots stacked over time. Re-evaluate interest using the full picture, not just the latest batch.`,
    );
  }

  const analysis = await analyzeWithVision(
    visionImages,
    getDeepReadSystemPrompt(),
    buildDeepReadUserPrompt(customName, platform, tagList, visionImages.length),
  );

  const analysisStored = withSessionMeta(analysis, customName, platform);
  const prevHistory = normalizeInterestHistory(existing?.interest_history);
  const previous_score = prevHistory.length ? prevHistory[prevHistory.length - 1]!.score : null;

  const historyEntry: InterestHistoryEntry = {
    score: analysis.interest_level,
    date: new Date().toISOString(),
    screenshot_count: allPaths.length,
    summary: sanitizeCharmText(analysis.interest_summary).slice(0, 140),
  };

  const interest_history = appendInterestEntry(prevHistory, historyEntry);

  let charm_messages: CharmMessage[] = preserveCharmMessages
    ? ((existing?.charm_messages as CharmMessage[]) ?? [])
    : [];

  if (charm_messages.length === 0 && analysis.charm_opening) {
    charm_messages = [
      {
        role: 'charm',
        content: sanitizeCharmText(analysis.charm_opening),
        timestamp: new Date().toISOString(),
      },
    ];
  }

  return {
    analysis: analysisStored,
    screenshot_urls: allPaths,
    interest_history,
    previous_score,
    charm_messages,
  };
}

export function mapDeepReadRecord(row: Record<string, unknown>): DeepReadRecord {
  const analysis = normalizeDeepReadAnalysis(row.analysis_json);
  const session = readSessionMeta(analysis, {
    custom_name: row.custom_name as string | null | undefined,
    profile_name: row.profile_name as string | null | undefined,
    platform: row.platform as string | null | undefined,
  });
  return {
    id: String(row.id),
    user_id: String(row.user_id),
    character_id: row.character_id ? String(row.character_id) : null,
    custom_name: session.custom_name,
    platform: session.platform,
    screenshot_urls: (row.screenshot_urls as string[]) ?? [],
    analysis_json: analysis,
    interest_history: normalizeInterestHistory(row.interest_history),
    charm_messages: (row.charm_messages as CharmMessage[]) ?? [],
    created_at: String(row.created_at),
    updated_at: String(row.updated_at),
  };
}
