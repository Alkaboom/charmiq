/** Shared Deep Read visual tokens (UI only). */

import { sanitizeCharmText } from '@/lib/charm-text';
import type { CharmMessage, DeepReadAnalysis } from '@/types/deep-read';

export const DR_SURFACE =
  'rounded-2xl border border-[color:var(--surface-border)] bg-card shadow-sm';

export const DR_SURFACE_STYLE = {
  boxShadow: '0 1px 3px rgba(0,0,0,0.06)',
} as const;

/** @deprecated Use DR_SURFACE */
export const DEEP_READ_CARD_CLASS = DR_SURFACE;

/** @deprecated Use DR_SURFACE_STYLE */
export const DEEP_READ_CARD_STYLE = DR_SURFACE_STYLE;

export const DEEP_READ_SECTION_TITLE =
  'font-display text-base font-semibold tracking-tight text-foreground';

export const DEEP_READ_BODY = 'text-sm font-normal leading-relaxed text-foreground/90';

export const DEEP_READ_LABEL =
  'text-[11px] font-medium uppercase tracking-wider text-subtext';

export const DEEP_READ_SCORE = 'font-display font-semibold tracking-tight text-foreground';

export const DEEP_READ_PLATFORMS = [
  'Instagram',
  'WhatsApp',
  'Tinder',
  'Snapchat',
  'iMessage',
  'Other',
] as const;

/** Title-case for list/header display (storage keeps raw user input). */
export function formatDeepReadDisplayName(name: string): string {
  const trimmed = name.trim();
  if (!trimmed) return 'Unknown';
  return trimmed
    .split(/\s+/)
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join(' ');
}

/** Two-letter initials for neutral list avatars. */
export function deepReadInitials(name: string): string {
  const display = formatDeepReadDisplayName(name);
  const parts = display.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0]![0] ?? ''}${parts[1]![0] ?? ''}`.toUpperCase();
  }
  return display.slice(0, 2).toUpperCase() || '?';
}

/** @deprecated Prefer neutral `DeepReadAvatar` — kept for legacy call sites. */
export function avatarGradient(name: string): string {
  const palette = [
    'linear-gradient(135deg, #7C3AED 0%, #4C1D95 100%)',
    'linear-gradient(135deg, #6366F1 0%, #4338CA 100%)',
    'linear-gradient(135deg, #EC4899 0%, #9D174D 100%)',
    'linear-gradient(135deg, #F59E0B 0%, #B45309 100%)',
  ];
  const code = name.charCodeAt(0) || 65;
  return palette[code % palette.length]!;
}

export function formatDaysAgo(iso: string): string {
  const ms = Date.now() - new Date(iso).getTime();
  const days = Math.floor(ms / 86_400_000);
  if (days <= 0) return 'Today';
  if (days === 1) return '1 day ago';
  return `${days} days ago`;
}

export function shouldWaitToReply(interestLevel: number, firstAction: string): boolean {
  const lower = firstAction.toLowerCase();
  const waitPhrases = [
    "don't reply",
    'do not reply',
    'wait',
    'silence',
    'no contact',
    'stop texting',
    "don't text",
    'hold off',
    'give it space',
    'pull back',
  ];
  if (interestLevel < 35) return true;
  return waitPhrases.some((p) => lower.includes(p));
}

export function waitTimerKey(deepReadId: string): string {
  return `deep-read-wait-${deepReadId}`;
}

const WAIT_DAYS = 7;

function padWaitPlan(lines: string[]): string[] {
  const out = lines.filter(Boolean).slice(0, WAIT_DAYS);
  while (out.length < WAIT_DAYS) {
    out.push('Stay silent. Let them wonder where you went.');
  }
  return out;
}

/** Build seven daily wait actions when AI did not return a full wait_plan. */
export function buildWaitDayPlan(analysis: DeepReadAnalysis): string[] {
  const score = analysis.interest_level;
  const first = analysis.what_to_do_next?.[0]?.trim() ?? '';
  const manip = analysis.manipulation_patterns?.detected ?? false;
  const declining = analysis.momentum?.direction === 'Declining';

  if (score < 20) {
    return padWaitPlan([
      'Do not reply. No stories, no likes, no typing in the thread.',
      'Still silent. Delete any draft message you wrote.',
      'Keep your phone out of reach for an hour tonight. No checking.',
      'If you feel the urge to reach out, go do something physical instead.',
      'Halfway there. Your absence is doing more than another text would.',
      'If they have not reached out, that is your answer. Stay quiet.',
      'Day seven. Only respond if they initiate with real effort, not a lazy hey.',
    ]);
  }

  if (score < 35 || manip) {
    const opener = first || 'She needs space. Silence is your strongest move right now.';
    return padWaitPlan([
      opener,
      'Still no contact. Do not check if they are online.',
      'Stay off their profile. Curiosity looks like chasing from their side.',
      'If friends ask about them, keep it vague. Do not vent publicly.',
      'Halfway through the reset. Let them sit with your absence.',
      declining
        ? 'Momentum is dropping. Do not rescue the conversation with a double text.'
        : 'You are rebuilding leverage. One more day of silence.',
      manip
        ? 'If they reach out, match their energy, not your anxiety. Short replies only.'
        : 'End of week. If they reach out warmly, you can re-engage lightly. If not, pull back further.',
    ]);
  }

  return padWaitPlan([
    first || 'Give it a day before you reply. Let them feel the gap.',
    'Still wait. A delayed response reads as confidence, not disinterest.',
    'If they double text, good sign. Still hold off until tomorrow.',
    'Use today to live your life, not refresh the chat.',
    'Halfway. You are showing you have a life outside this thread.',
    'Almost there. When you do reply, keep it light and specific.',
    'You can re-engage now if the vibe calls for it. One message, no essay.',
  ]);
}

export function resolveWaitPlan(analysis: DeepReadAnalysis): string[] {
  const raw = analysis.wait_plan;
  if (Array.isArray(raw) && raw.filter((s) => typeof s === 'string' && s.trim()).length >= WAIT_DAYS) {
    return raw.slice(0, WAIT_DAYS).map((s) => s.trim());
  }
  return buildWaitDayPlan(analysis);
}

export function waitPlanSubtitle(interestLevel: number): string {
  if (interestLevel < 20) {
    return 'Give it at least 7 days. Let your absence do the talking.';
  }
  if (interestLevel < 35) {
    return 'She needs space. Silence is your strongest move right now.';
  }
  return 'Give it at least 7 days. Let your absence do the talking.';
}

type SessionRow = {
  custom_name?: string | null;
  profile_name?: string | null;
  platform?: string | null;
};

export function readSessionMeta(
  analysis: DeepReadAnalysis | null | undefined,
  row?: SessionRow,
): { custom_name: string; platform: string } {
  if (!analysis || typeof analysis !== 'object') {
    return {
      custom_name: row?.custom_name?.trim() || row?.profile_name?.trim() || 'Unknown',
      platform: row?.platform?.trim() || 'Messages',
    };
  }

  const legacyName = row?.profile_name?.trim();
  const legacySession = analysis._session as
    | { custom_name?: string; profile_name?: string; platform?: string }
    | undefined;
  const sessionName =
    row?.custom_name?.trim() ||
    legacyName ||
    legacySession?.custom_name?.trim() ||
    legacySession?.profile_name?.trim() ||
    'Unknown';
  return {
    custom_name: sessionName,
    platform:
      row?.platform?.trim() ||
      legacySession?.platform?.trim() ||
      'Messages',
  };
}

export function withSessionMeta(
  analysis: DeepReadAnalysis,
  custom_name: string,
  platform: string,
): DeepReadAnalysis {
  return {
    ...analysis,
    charm_opening: sanitizeCharmText(analysis.charm_opening ?? ''),
    _session: { custom_name, platform },
  };
}

export function briefRelationshipNote(analysis: DeepReadAnalysis): string {
  const note = analysis.compatibility_note?.trim();
  if (note) return note;
  return analysis.interest_summary?.trim() || analysis.phase.advice;
}

export function briefDontDoNote(analysis: DeepReadAnalysis): string {
  if (analysis.manipulation_patterns?.detected && analysis.manipulation_patterns.what_to_do) {
    return analysis.manipulation_patterns.what_to_do;
  }
  const warning = analysis.between_the_lines.warning?.trim();
  if (warning) return warning.length > 180 ? `${warning.slice(0, 177)}…` : warning;
  const avoid = (analysis.what_to_do_next ?? []).find((a) =>
    /don't|do not|avoid|wait|stop|never/i.test(a),
  );
  return avoid ?? 'Avoid chasing, double texting, or forcing a response.';
}

/** Only charm_opening as the first message, never separate briefing cards. */
export function resolveCharmMessages(
  analysis: DeepReadAnalysis,
  saved: CharmMessage[] = [],
): CharmMessage[] {
  if (saved.length > 0) {
    return saved.map((m) => ({
      ...m,
      content: sanitizeCharmText(m.content),
    }));
  }
  const opening = analysis.charm_opening?.trim();
  if (!opening) return [];
  return [
    {
      role: 'charm',
      content: sanitizeCharmText(opening),
      timestamp: new Date().toISOString(),
    },
  ];
}
