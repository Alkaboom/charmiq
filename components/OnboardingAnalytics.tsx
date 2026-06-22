'use client';

import { useEffect } from 'react';

import { ANALYTICS_EVENTS } from '@/lib/analytics-events';
import { trackClientEvent } from '@/lib/analytics-client';

type Props = {
  questionIndex: number;
  showResult: boolean;
  resultType?: string;
  answers: Partial<Record<'q1' | 'q2' | 'q3' | 'q4' | 'q5', string>>;
};

export function OnboardingAnalytics({ questionIndex, showResult, resultType, answers }: Props) {
  useEffect(() => {
    if (showResult && resultType) {
      trackClientEvent(ANALYTICS_EVENTS.onboardingComplete, {
        resultType,
        q1: answers.q1,
        q2: answers.q2,
        q3: answers.q3,
        q4_age: answers.q4,
        q5_source: answers.q5,
        q4: answers.q5,
      });
    }
  }, [showResult, resultType, answers]);

  useEffect(() => {
    if (showResult) return;
    const step = ['q1', 'q2', 'q3', 'q4', 'q5'][questionIndex];
    if (step) {
      trackClientEvent(ANALYTICS_EVENTS.onboardingStep, { step });
    }
  }, [questionIndex, showResult]);

  return null;
}

export function trackOnboardingAnswer(
  question: string,
  answer: string,
  answerLabel: string,
): void {
  trackClientEvent(ANALYTICS_EVENTS.onboardingAnswer, { question, answer, answerLabel });
}

export function trackOnboardingSkip(): void {
  trackClientEvent(ANALYTICS_EVENTS.onboardingSkip);
}

export function trackOnboardingCta(target: 'trial' | 'plans'): void {
  trackClientEvent(ANALYTICS_EVENTS.onboardingCta, { target });
}
