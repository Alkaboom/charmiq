'use client';

import { useCallback, useEffect, useState } from 'react';
import type { UsageCheckResult } from '@/lib/usage-core';
import { useTheme } from '@/lib/theme-context';

type Props = {
  usage?: UsageCheckResult | null;
  onUsageChange?: (usage: UsageCheckResult) => void;
};

export function PromptCounter({ usage: externalUsage, onUsageChange }: Props) {
  const { theme } = useTheme();
  const lightChrome = theme.appBackground === '#FFFFFF';
  const [usage, setUsage] = useState<UsageCheckResult | null>(externalUsage ?? null);

  const refreshUsage = useCallback(async () => {
    try {
      const res = await fetch('/api/usage');
      if (res.ok) {
        const data = (await res.json()) as UsageCheckResult;
        setUsage(data);
        onUsageChange?.(data);
      }
    } catch {
      /* silently fail */
    }
  }, [onUsageChange]);

  useEffect(() => {
    if (!externalUsage) {
      void refreshUsage();
    }
  }, [externalUsage, refreshUsage]);

  useEffect(() => {
    if (externalUsage) {
      setUsage(externalUsage);
    }
  }, [externalUsage]);

  if (!usage) return null;

  if (usage.unlimited) {
    return (
      <div
        className={
          lightChrome
            ? 'inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold'
            : 'inline-flex items-center gap-1.5 rounded-full border border-violet/30 bg-violet/10 px-3 py-1.5 text-xs font-semibold'
        }
        style={
          lightChrome
            ? {
                borderColor: `${theme.accent}44`,
                backgroundColor: `${theme.accent}14`,
                color: theme.accent,
              }
            : undefined
        }
      >
        <span className={lightChrome ? '' : 'text-violet'}>∞</span>
      </div>
    );
  }

  const remaining =
    usage.creditsRemaining ?? Math.max((usage.dailyLimit ?? 0) - usage.usedToday, 0);
  const total = usage.dailyLimit ?? 0;
  const percentRemaining = total > 0 ? (remaining / total) * 100 : 0;

  // Color coding based on remaining
  let colorClasses = 'border-emerald-500/30 bg-emerald-500/10 text-emerald-400';
  if (total === 0 || remaining === 0) {
    colorClasses = 'border-red-500/30 bg-red-500/10 text-red-400';
  } else if (remaining <= 5) {
    colorClasses = 'border-red-500/30 bg-red-500/10 text-red-400';
  } else if (percentRemaining < 20) {
    colorClasses = 'border-yellow-500/30 bg-yellow-500/10 text-yellow-400';
  }

  return (
    <div className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium ${colorClasses}`}>
      <span>
        {remaining} / {total}
      </span>
    </div>
  );
}
