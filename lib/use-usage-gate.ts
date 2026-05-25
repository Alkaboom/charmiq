'use client';

import { useCallback, useEffect, useState } from 'react';

import { useDevPreview } from '@/components/DevPreviewProvider';
import { isOutOfCredits, type UsageCheckResult } from '@/lib/usage-core';

export function useUsageGate(options?: { autoPaywall?: boolean }) {
  const { overrideUsage, previewPlan, trackGeneration } = useDevPreview();
  const autoPaywall = options?.autoPaywall !== false;
  const [usage, setUsage] = useState<UsageCheckResult | null>(null);
  const [usageLoading, setUsageLoading] = useState(true);
  const [paywall, setPaywall] = useState(false);

  const refreshUsage = useCallback(async (): Promise<UsageCheckResult | null> => {
    try {
      const res = await fetch('/api/usage');
      if (!res.ok) return null;
      const u = (await res.json()) as UsageCheckResult;
      setUsage(u);
      return u;
    } catch {
      return null;
    }
  }, []);

  useEffect(() => {
    void (async () => {
      const u = await refreshUsage();
      if (autoPaywall && u && isOutOfCredits(u)) {
        setPaywall(true);
      }
      setUsageLoading(false);
    })();
  }, [refreshUsage, autoPaywall]);

  /** Call after every successful AI API response so PromptCounter stays in sync. */
  const afterAiCall = useCallback(async (): Promise<UsageCheckResult | null> => {
    const u = await refreshUsage();
    if (previewPlan) trackGeneration();
    return u;
  }, [refreshUsage, previewPlan, trackGeneration]);

  const eu = overrideUsage(usage);
  /** Out of credits — free tier (0 cap) or paid plan exhausted. */
  const atLimit = isOutOfCredits(eu);
  /** Unpaid included/free tier (always 0 credits). */
  const isFreeUser = Boolean(eu && !eu.isAdmin && eu.plan === 'free');

  return {
    usage,
    eu,
    usageLoading,
    paywall,
    setPaywall,
    isFreeUser,
    atLimit,
    refreshUsage,
    afterAiCall,
  };
}
