'use client';

import type { StoredQuizAnswers } from '@/lib/onboarding-quiz-storage';

export type OnboardingPersistPayload = StoredQuizAnswers & {
  result_type: string;
};

export async function persistOnboardingAnswers(
  payload: OnboardingPersistPayload,
): Promise<{ ok: true } | { ok: false; message: string }> {
  const res = await fetch('/api/onboarding/save', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });

  const data = (await res.json()) as { error?: string; ok?: boolean };
  if (!res.ok) {
    return { ok: false, message: data.error ?? 'Could not save onboarding answers.' };
  }
  return { ok: true };
}
