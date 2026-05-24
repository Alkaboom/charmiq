import { sanitizeCharmText } from '@/lib/charm-text';
import type { DeepReadAnalysis, InterestColor } from '@/types/deep-read';

function clamp(n: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, n));
}

function asString(v: unknown, fallback = ''): string {
  return typeof v === 'string' ? v : fallback;
}

function asNumber(v: unknown, fallback: number): number {
  const n = typeof v === 'number' ? v : Number(v);
  return Number.isFinite(n) ? n : fallback;
}

function asEnum<T extends string>(v: unknown, allowed: readonly T[], fallback: T): T {
  return typeof v === 'string' && (allowed as readonly string[]).includes(v) ? (v as T) : fallback;
}

function asStringArray(v: unknown, fallback: string[]): string[] {
  if (!Array.isArray(v)) return fallback;
  const items = v.filter((x) => typeof x === 'string') as string[];
  return items.length ? items : fallback;
}

/** Coerce stored or partial AI JSON into a safe DeepReadAnalysis shape (client + server). */
export function normalizeDeepReadAnalysis(raw: unknown): DeepReadAnalysis {
  const o = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const legacy = asString(o.what_shes_doing);
  const qs = (o.quick_stats && typeof o.quick_stats === 'object' ? o.quick_stats : {}) as Record<string, unknown>;
  const ph = (o.phase && typeof o.phase === 'object' ? o.phase : {}) as Record<string, unknown>;
  const mp = (o.manipulation_patterns && typeof o.manipulation_patterns === 'object'
    ? o.manipulation_patterns
    : {}) as Record<string, unknown>;
  const btl = (o.between_the_lines && typeof o.between_the_lines === 'object'
    ? o.between_the_lines
    : {}) as Record<string, unknown>;
  const pers = (o.personality && typeof o.personality === 'object' ? o.personality : {}) as Record<string, unknown>;
  const att = (o.attachment_style && typeof o.attachment_style === 'object'
    ? o.attachment_style
    : {}) as Record<string, unknown>;
  const pow = (o.power_dynamic && typeof o.power_dynamic === 'object'
    ? o.power_dynamic
    : {}) as Record<string, unknown>;
  const mom = (o.momentum && typeof o.momentum === 'object' ? o.momentum : {}) as Record<string, unknown>;
  const tm = (o.test_message && typeof o.test_message === 'object' ? o.test_message : {}) as Record<string, unknown>;
  const dg = (o.detected_genders && typeof o.detected_genders === 'object'
    ? o.detected_genders
    : {}) as Record<string, unknown>;

  const interestLevel = clamp(asNumber(o.interest_level, 50), 0, 100);
  const interestColor = asEnum<InterestColor>(
    o.interest_color,
    ['red', 'amber', 'green', 'violet'] as const,
    interestLevel <= 30 ? 'red' : interestLevel <= 55 ? 'amber' : interestLevel <= 80 ? 'green' : 'violet',
  );

  return {
    interest_level: interestLevel,
    interest_summary: asString(o.interest_summary, 'Mixed signals — read the breakdown below.'),
    interest_color: interestColor,
    detected_genders: {
      user_gender: asString(dg.user_gender, 'unclear'),
      subject_gender: asString(dg.subject_gender, 'unclear'),
    },
    quick_stats: {
      response_time: asEnum(qs.response_time, ['Fast', 'Medium', 'Slow'] as const, 'Medium'),
      initiates_first: asEnum(qs.initiates_first, ['Often', 'Sometimes', 'Rarely'] as const, 'Sometimes'),
      effort_score: clamp(asNumber(qs.effort_score, 5), 0, 10),
      energy_level: asEnum(qs.energy_level, ['High', 'Medium', 'Low'] as const, 'Medium'),
    },
    phase: {
      current: asEnum(ph.current, ['Introduction', 'Building', 'Tension', 'Deep'] as const, 'Building'),
      should_be: asEnum(ph.should_be, ['Introduction', 'Building', 'Tension', 'Deep'] as const, 'Building'),
      advice: asString(ph.advice, 'Match their energy but add a little edge.'),
    },
    what_theyre_doing: asString(o.what_theyre_doing, legacy || 'They are keeping things surface-level while testing your interest.'),
    green_flags: asStringArray(o.green_flags, ['Shows up consistently in the thread']),
    red_flags: asStringArray(o.red_flags, ['Low effort replies when you invest more']),
    manipulation_patterns: {
      detected: Boolean(mp.detected),
      patterns: asStringArray(mp.patterns, []),
      explanation: asString(mp.explanation, ''),
      severity: asEnum(mp.severity, ['Low', 'Medium', 'High'] as const, 'Low'),
      what_to_do: asString(mp.what_to_do, ''),
    },
    between_the_lines: {
      hard_truth: asString(btl.hard_truth, 'The interest is real but guarded.'),
      warning: asString(btl.warning, 'Do not over-invest before they match your effort.'),
      prediction: asString(btl.prediction, 'They will stay responsive if you keep it light.'),
    },
    personality: {
      openness: clamp(asNumber(pers.openness, 50), 0, 100),
      conscientiousness: clamp(asNumber(pers.conscientiousness, 50), 0, 100),
      extraversion: clamp(asNumber(pers.extraversion, 50), 0, 100),
      agreeableness: clamp(asNumber(pers.agreeableness, 50), 0, 100),
      emotional_availability: clamp(asNumber(pers.emotional_availability, 50), 0, 100),
      summary: asString(pers.summary, ''),
    },
    attachment_style: {
      type: asEnum(att.type, ['Secure', 'Anxious', 'Avoidant', 'Fearful'] as const, 'Secure'),
      anxiety_score: clamp(asNumber(att.anxiety_score, 40), 0, 100),
      avoidance_score: clamp(asNumber(att.avoidance_score, 40), 0, 100),
      what_it_means: asString(att.what_it_means, ''),
      what_to_do: asString(att.what_to_do, ''),
    },
    power_dynamic: {
      score: clamp(asNumber(pow.score, 0), -50, 50),
      label: asString(pow.label, 'Balanced'),
      advice: asString(pow.advice, ''),
    },
    momentum: {
      direction: asEnum(mom.direction, ['Growing', 'Stable', 'Declining'] as const, 'Stable'),
      summary: asString(mom.summary, ''),
    },
    what_to_do_next: asStringArray(o.what_to_do_next, [
      'Pull back slightly and let them initiate next.',
      'Reference something specific they said earlier.',
      'Suggest a low-pressure plan instead of endless texting.',
    ]).slice(0, 3),
    wait_plan: asStringArray(o.wait_plan, []).slice(0, 7),
    test_message: {
      message: asString(tm.message, 'You seem quieter today — everything good on your end?'),
      why: asString(tm.why, 'Tests whether they will engage with substance.'),
      if_positive: asString(tm.if_positive, 'They open up — interest is real.'),
      if_negative: asString(tm.if_negative, 'They stay flat — deprioritize.'),
    },
    compatibility_note: asString(o.compatibility_note, ''),
    charm_opening: sanitizeCharmText(
      asString(
        o.charm_opening,
        "Okay so I read through your thread. Something stood out right away. Are you actually into them or is this more about wanting validation?",
      ),
    ),
    _session:
      o._session && typeof o._session === 'object'
        ? {
            custom_name: asString((o._session as Record<string, unknown>).custom_name, ''),
            platform: asString((o._session as Record<string, unknown>).platform, ''),
          }
        : undefined,
  };
}
