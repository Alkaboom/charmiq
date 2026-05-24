import type { InterestHistoryEntry } from '@/types/deep-read';

export type InterestTrend = 'up' | 'down' | 'flat';

export function interestTrend(prev: number, next: number): InterestTrend {
  if (next > prev) return 'up';
  if (next < prev) return 'down';
  return 'flat';
}

export function interestDelta(prev: number, next: number): number {
  return next - prev;
}

/** One line trend label from full history. */
export function trendSummary(history: InterestHistoryEntry[]): string {
  if (history.length < 2) return 'First read';
  const scores = history.map((h) => h.score);
  const first = scores[0]!;
  const last = scores[scores.length - 1]!;
  const delta = last - first;
  const ups = scores.filter((s, i) => i > 0 && s > scores[i - 1]!).length;
  const downs = scores.filter((s, i) => i > 0 && s < scores[i - 1]!).length;

  if (delta >= 15 && ups > downs) return 'Warming up';
  if (delta <= -15 && downs > ups) return 'Cooling down';
  if (ups > 0 && downs > 0) return 'Mixed signals';
  if (delta > 5) return 'Warming up';
  if (delta < -5) return 'Cooling down';
  return 'Holding steady';
}

export function latestTrend(history: InterestHistoryEntry[]): InterestTrend {
  if (history.length < 2) return 'flat';
  const prev = history[history.length - 2]!.score;
  const last = history[history.length - 1]!.score;
  return interestTrend(prev, last);
}

export function normalizeInterestHistory(raw: unknown): InterestHistoryEntry[] {
  if (!Array.isArray(raw)) return [];
  const out: InterestHistoryEntry[] = [];
  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const o = item as Record<string, unknown>;
    const score = Number(o.score);
    if (!Number.isFinite(score)) continue;
    out.push({
      score: Math.round(score),
      date: String(o.date ?? new Date().toISOString()),
      screenshot_count: typeof o.screenshot_count === 'number' ? o.screenshot_count : undefined,
      summary: typeof o.summary === 'string' ? o.summary : undefined,
    });
  }
  return out;
}

export function appendInterestEntry(
  prev: InterestHistoryEntry[],
  entry: InterestHistoryEntry,
): InterestHistoryEntry[] {
  return [...prev, entry];
}
