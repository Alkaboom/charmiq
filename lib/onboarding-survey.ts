/** Labels for onboarding quiz analytics (admin dashboards). */

export const ONBOARDING_QUESTION_LABELS: Record<string, string> = {
  q1: 'Biggest texting problem',
  q2: 'Texting game rating',
  q3: 'Main goal',
  q4: 'Age range',
  q5: 'How they found CharmIQ',
};

export const ONBOARDING_AGE_LABELS: Record<string, string> = {
  A: '18–22',
  B: '22–28',
  C: '28+',
};

/** Map quiz answer codes to admin funnel bands (includes legacy codes). */
export function ageBandFromQuizCode(code: string): string {
  if (code === 'A') return '18–22';
  if (code === 'B') return '22–28';
  if (code === 'C') return '28+';
  if (code === 'D' || code === 'E') return '28+';
  return ONBOARDING_AGE_LABELS[code] ?? code;
}

export const ONBOARDING_SOURCE_LABELS: Record<string, string> = {
  A: 'Instagram',
  B: 'TikTok',
  C: 'YouTube',
  D: 'Other',
};

export type OnboardingAnswerRow = { id: string; label: string; count: number };

export type OnboardingQuestionBreakdown = {
  id: string;
  title: string;
  options: OnboardingAnswerRow[];
};

export type OnboardingCrossTabRow = {
  age: string;
  source: string;
  count: number;
};
