export const ONBOARDING_QUIZ_STORAGE_KEY = 'charmiq_quiz_answers';

export type StoredQuizAnswers = {
  q1?: string;
  q2?: string;
  q3?: string;
  q4?: string;
  q5?: string;
  result_type?: string;
};

export function saveQuizAnswersToStorage(answers: StoredQuizAnswers, resultType: string): void {
  if (typeof window === 'undefined') return;
  window.localStorage.setItem(
    ONBOARDING_QUIZ_STORAGE_KEY,
    JSON.stringify({ ...answers, result_type: resultType }),
  );
}

export function loadQuizAnswersFromStorage(): StoredQuizAnswers | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(ONBOARDING_QUIZ_STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as StoredQuizAnswers;
  } catch {
    return null;
  }
}

export const ONBOARDING_RESULT_STEP = 'result';
