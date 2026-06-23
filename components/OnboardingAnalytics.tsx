'use client';

import { useEffect, useRef } from 'react';

import { ANALYTICS_EVENTS } from '@/lib/analytics-events';
import { trackClientEvent } from '@/lib/analytics-client';
import {
  ageBandFromQuizAnswer,
  phCapture,
  phSetPersonProperties,
  persistTrafficSource,
  trafficSourceFromQuizAnswer,
} from '@/lib/posthog-client';

type Props = {
  questionIndex: number;
  phase: 'quiz' | 'auth' | 'result';
  showResult: boolean;
  resultType?: string;
  answers: Partial<Record<'q1' | 'q2' | 'q3' | 'q4' | 'q5', string>>;
};

export function OnboardingAnalytics({ questionIndex, phase, showResult, resultType, answers }: Props) {
  const startedRef = useRef(false);
  const completedRef = useRef(false);
  const resultViewedRef = useRef(false);

  useEffect(() => {
    if (startedRef.current) return;
    startedRef.current = true;
    phCapture('onboarding_started');
  }, []);

  useEffect(() => {
    if (!showResult || !resultType || completedRef.current) return;
    completedRef.current = true;
    trackClientEvent(ANALYTICS_EVENTS.onboardingComplete, {
      resultType,
      q1: answers.q1,
      q2: answers.q2,
      q3: answers.q3,
      q4_age: answers.q4,
      q5_source: answers.q5,
      q4: answers.q5,
    });
  }, [showResult, resultType, answers]);

  useEffect(() => {
    if (phase !== 'result' || resultViewedRef.current) return;
    resultViewedRef.current = true;
    phCapture('result_viewed', { result_type: resultType });
  }, [phase, resultType]);

  useEffect(() => {
    if (phase !== 'quiz' || showResult) return;
    const step = ['q1', 'q2', 'q3', 'q4', 'q5'][questionIndex];
    if (step) {
      trackClientEvent(ANALYTICS_EVENTS.onboardingStep, { step });
    }
  }, [questionIndex, showResult, phase]);

  return null;
}

export function trackOnboardingAnswer(
  question: string,
  answer: string,
  answerLabel: string,
): void {
  trackClientEvent(ANALYTICS_EVENTS.onboardingAnswer, { question, answer, answerLabel });
  phCapture('onboarding_question_answered', { question, answer, answer_label: answerLabel });

  if (question === 'q4') {
    const ageBand = ageBandFromQuizAnswer(answer);
    if (ageBand) phSetPersonProperties({ age_band: ageBand });
  }
  if (question === 'q5') {
    const source = trafficSourceFromQuizAnswer(answer);
    if (source) {
      persistTrafficSource(source);
      phSetPersonProperties({ traffic_source: source });
    }
  }
}

export function trackOnboardingSkip(): void {
  trackClientEvent(ANALYTICS_EVENTS.onboardingSkip);
}

export function trackOnboardingCta(target: 'trial' | 'plans'): void {
  trackClientEvent(ANALYTICS_EVENTS.onboardingCta, { target });
}

export function trackOnboardingQuizCompleted(resultType: string): void {
  phCapture('onboarding_completed', { result_type: resultType, stage: 'quiz_finished' });
}
