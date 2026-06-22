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
  B: '22–26',
  C: '26–28',
  D: '28–32',
  E: '32+',
};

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
