'use client';

import { useCallback, useEffect, useState } from 'react';

import { useDevPreview } from '@/components/DevPreviewProvider';
import type { UsageCheckResult } from '@/lib/usage';

export function useUsageGate(options?: { autoPaywall?: boolean }) {
  const { overrideUsage } = useDevPreview();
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
      if (autoPaywall && u && (!u.hasActiveSubscription || u.shouldShowPaywall)) {
        setPaywall(true);
      }
      setUsageLoading(false);
    })();
  }, [refreshUsage, autoPaywall]);

  const eu = overrideUsage(usage);
  const isFreeUser = Boolean(eu && !eu.hasActiveSubscription && !eu.isAdmin);
  const atLimit = Boolean(
    isFreeUser || (eu && !eu.unlimited && eu.allowed === false),
  );

  return {
    usage,
    eu,
    usageLoading,
    paywall,
    setPaywall,
    isFreeUser,
    atLimit,
    refreshUsage,
  };
}
