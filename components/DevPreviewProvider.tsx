'use client';

import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';

import { LIMITS } from '@/constants/limits';
import type { PlanTier } from '@/constants/plans';
import type { UsageCheckResult } from '@/lib/usage-core';

type DevPreviewCtx = {
  previewPlan: PlanTier | null;
  setPreviewPlan: (plan: PlanTier | null) => void;
  isDevMode: boolean;
  /** Wraps real usage data — swaps plan limits and uses session counter */
  overrideUsage: (real: UsageCheckResult | null) => UsageCheckResult | null;
  overridePlan: (real: PlanTier) => PlanTier;
  /** Call after each successful generation to tick the session counter */
  trackGeneration: () => void;
};

const Ctx = createContext<DevPreviewCtx>({
  previewPlan: null,
  setPreviewPlan: () => {},
  isDevMode: false,
  overrideUsage: (r) => r,
  overridePlan: (r) => r,
  trackGeneration: () => {},
});

export function DevPreviewProvider({ children }: { children: React.ReactNode }) {
  const [previewPlan, setPreviewPlanRaw] = useState<PlanTier | null>(null);
  const [isDevMode, setIsDevMode] = useState(false);
  const [sessionUsed, setSessionUsed] = useState(0);
  const realCharCountRef = useRef(0);

  useEffect(() => {
    setIsDevMode(
      typeof window !== 'undefined' &&
        (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1')
    );
  }, []);

  const setPreviewPlan = useCallback((plan: PlanTier | null) => {
    setPreviewPlanRaw(plan);
    setSessionUsed(0);
  }, []);

  const trackGeneration = useCallback(() => {
    setSessionUsed((prev) => prev + 1);
  }, []);

  const overrideUsage = useCallback(
    (real: UsageCheckResult | null): UsageCheckResult | null => {
      if (!previewPlan) return real;

      if (real?.characterCount != null) {
        realCharCountRef.current = real.characterCount;
      }

      const limits = LIMITS[previewPlan];
      const unlimitedResponses = !Number.isFinite(limits.responsesPerDay);
      const unlimitedChars = !Number.isFinite(limits.maxCharacters);
      const dailyLimit = unlimitedResponses ? null : limits.responsesPerDay;
      const charLimit = unlimitedChars ? null : limits.maxCharacters;
      const allowed = unlimitedResponses || sessionUsed < limits.responsesPerDay;

      return {
        plan: previewPlan,
        usedToday: unlimitedResponses ? 0 : sessionUsed,
        dailyLimit,
        unlimited: unlimitedResponses,
        allowed,
        shouldShowPaywall: !allowed,
        isAdmin: previewPlan === 'elite',
        characterCount: realCharCountRef.current,
        characterLimit: charLimit,
      };
    },
    [previewPlan, sessionUsed]
  );

  const overridePlan = useCallback(
    (real: PlanTier): PlanTier => previewPlan ?? real,
    [previewPlan]
  );

  return (
    <Ctx.Provider
      value={{ previewPlan, setPreviewPlan, isDevMode, overrideUsage, overridePlan, trackGeneration }}
    >
      {children}
    </Ctx.Provider>
  );
}

export function useDevPreview() {
  return useContext(Ctx);
}
