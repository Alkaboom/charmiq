'use client';

import { useEffect, useRef } from 'react';

import { ANALYTICS_EVENTS } from '@/lib/analytics-events';
import { trackClientEvent } from '@/lib/analytics-client';

type Props = {
  questionIndex: number;
  showResult: boolean;
  resultType?: string;
  q4Answer?: string;
};

export function OnboardingAnalytics({ questionIndex, showResult, resultType, q4Answer }: Props) {
  const viewed = useRef(false);

  useEffect(() => {
    if (viewed.current) return;
    viewed.current = true;
    trackClientEvent(ANALYTICS_EVENTS.onboardingView);
  }, []);

  useEffect(() => {
    if (showResult && resultType) {
      trackClientEvent(ANALYTICS_EVENTS.onboardingComplete, {
        resultType,
        q4: q4Answer,
      });
    }
  }, [showResult, resultType, q4Answer]);

  useEffect(() => {
    if (showResult) return;
    const step = ['q1', 'q2', 'q3', 'q4'][questionIndex];
    if (step) {
      trackClientEvent(ANALYTICS_EVENTS.onboardingStep, { step });
    }
  }, [questionIndex, showResult]);

  return null;
}

export function trackOnboardingSkip(): void {
  trackClientEvent(ANALYTICS_EVENTS.onboardingSkip);
}

export function trackOnboardingCta(target: 'trial' | 'plans'): void {
  trackClientEvent(ANALYTICS_EVENTS.onboardingCta, { target });
}
