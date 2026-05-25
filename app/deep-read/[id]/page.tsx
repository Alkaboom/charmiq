'use client';

import { useParams, useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';

import { CharmChat } from '@/components/deep-read/CharmChat';
import { DeepReadAnalyzingScreen } from '@/components/deep-read/DeepReadAnalyzingScreen';
import { DeepReadAnalytics } from '@/components/deep-read/DeepReadAnalytics';
import { InterestLevelChip } from '@/components/deep-read/InterestLevelChip';
import { OutOfPromptsBanner } from '@/components/OutOfPromptsBanner';
import { PromptCounter } from '@/components/PromptCounter';
import { fileToBase64, normalizeImageMediaType } from '@/lib/browser-image';
import { readSessionMeta, formatDeepReadDisplayName } from '@/lib/deep-read-ui';
import { normalizeDeepReadAnalysis } from '@/lib/deep-read-normalize';
import { toDeepReadPlan, type DeepReadPlan } from '@/lib/deep-read-tier';
import { MOBILE_FRAME_OVERLAY_CLASS } from '@/lib/mobile-shell';
import { createClient } from '@/lib/supabase/client';
import { useUsageGate } from '@/lib/use-usage-gate';
import type { UsageCheckResult } from '@/lib/usage-core';
import type { CharmMessage, DeepReadAnalysis, DeepReadRecord } from '@/types/deep-read';

function showInterestToast(score: number, delta: number | null | undefined) {
  if (delta == null || delta === 0) {
    toast.success(`Interest updated: ${score}%`);
    return;
  }
  if (delta > 0) {
    toast.success(`Interest updated ${score}% ↑ ${delta}%`);
  } else {
    toast(`Interest updated ${score}% ↓ ${Math.abs(delta)}%`, {
      style: { background: '#1a0a0a', color: '#f87171', border: '1px solid rgba(239,68,68,0.3)' },
    });
  }
}


function DeepReadSessionContent() {
  const params = useParams();
  const searchParams = useSearchParams();
  const deepReadId = String(params.id);
  const router = useRouter();
  const supabase = createClient();
  const { eu, usageLoading, atLimit, refreshUsage, afterAiCall } = useUsageGate({ autoPaywall: false });

  const showAnalytics = searchParams.get('view') === 'analytics';
  const [analyticsExiting, setAnalyticsExiting] = useState(false);

  const [record, setRecord] = useState<DeepReadRecord | null>(null);
  const [analysis, setAnalysis] = useState<DeepReadAnalysis | null>(null);
  const [customName, setCustomName] = useState('');
  const [platform, setPlatform] = useState('Messages');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [userPlan, setUserPlan] = useState<DeepReadPlan>('free');
  const [recordLoading, setRecordLoading] = useState(true);
  const [promptsRemaining, setPromptsRemaining] = useState(0);

  useEffect(() => {
    if (!eu) return;
    setUserPlan(toDeepReadPlan(eu.plan, eu.isAdmin));
    setPromptsRemaining(eu.unlimited ? 999 : Math.max((eu.dailyLimit ?? 0) - eu.usedToday, 0));
  }, [eu]);

  const load = useCallback(async () => {
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      router.replace('/login');
      return;
    }

    const { data: dr } = await supabase
      .from('deep_reads')
      .select(
        'id, analysis_json, updated_at, character_id, charm_messages, interest_history, screenshot_urls, user_id, created_at',
      )
      .eq('id', deepReadId)
      .eq('user_id', user.id)
      .maybeSingle();

    if (!dr?.analysis_json) {
      router.replace('/deep-read');
      setRecordLoading(false);
      return;
    }

    const row = dr as DeepReadRecord & { profile_name?: string };
    const analysis = normalizeDeepReadAnalysis(row.analysis_json);
    const session = readSessionMeta(analysis, row);

    setRecord({ ...row, analysis_json: analysis });
    setAnalysis(analysis);
    setCustomName(session.custom_name);
    setPlatform(session.platform);
    setRecordLoading(false);
  }, [deepReadId, router, supabase]);

  useEffect(() => {
    void load();
  }, [load]);

  const openAnalytics = () => {
    setAnalyticsExiting(false);
    router.push(`/deep-read/${deepReadId}?view=analytics`);
  };

  const closeAnalytics = () => {
    setAnalyticsExiting(true);
    window.setTimeout(() => {
      router.push(`/deep-read/${deepReadId}`);
      setAnalyticsExiting(false);
    }, 240);
  };

  const applyAnalysisUpdate = (
    data: {
      analysis: DeepReadAnalysis;
      record?: DeepReadRecord;
      interest_delta?: number | null;
    },
  ) => {
    setAnalysis(normalizeDeepReadAnalysis(data.analysis));
    if (data.record) {
      setRecord({
        ...data.record,
        analysis_json: normalizeDeepReadAnalysis(data.record.analysis_json),
      });
    }
    showInterestToast(data.analysis.interest_level, data.interest_delta);
  };

  const runReanalysis = async (files: File[], userMessage?: string) => {
    if (!analysis || !record) return;
    if (atLimit) return;
    if (files.length < 1) {
      toast.error('Pick at least one screenshot');
      return;
    }

    setIsAnalyzing(true);
    try {
      const screenshots = await Promise.all(
        files.map(async (f) => ({
          base64: await fileToBase64(f),
          mimeType: normalizeImageMediaType(f),
        })),
      );

      const tags: string[] = [];
      if (userMessage?.trim()) tags.push(`User note: ${userMessage.trim()}`);

      const res = await fetch('/api/deep-read', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          deepReadId,
          customName,
          platform,
          screenshots,
          tags,
        }),
      });

      if (res.status === 402) {
        void refreshUsage();
        return;
      }
      if (!res.ok) {
        const err = (await res.json()) as { error?: string };
        throw new Error(err.error ?? 'Analysis failed');
      }

      const data = (await res.json()) as {
        analysis: DeepReadAnalysis;
        record: DeepReadRecord;
        usage?: UsageCheckResult;
        prompts_remaining?: number | null;
        interest_delta?: number | null;
      };

      setAnalysis(normalizeDeepReadAnalysis(data.analysis));
      setRecord({
        ...data.record,
        analysis_json: normalizeDeepReadAnalysis(data.record.analysis_json),
      });
      if (data.usage) setUserPlan(toDeepReadPlan(data.usage.plan, data.usage.isAdmin));
      void refreshUsage();
      if (typeof data.prompts_remaining === 'number') setPromptsRemaining(data.prompts_remaining);
      showInterestToast(data.analysis.interest_level, data.interest_delta);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Could not analyze');
    } finally {
      setIsAnalyzing(false);
    }
  };

  if (!analysis || !record || usageLoading || recordLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background text-subtext">
        {usageLoading && analysis && record ? 'Loading…' : <div className="skeleton h-12 w-48 rounded-lg" />}
      </div>
    );
  }

  if (isAnalyzing) {
    return <DeepReadAnalyzingScreen subjectName={customName} />;
  }

  const plan = userPlan;

  return (
    <div className="relative flex h-full min-h-0 flex-1 flex-col overflow-hidden bg-background">
      <header className="shrink-0 border-b border-[color:var(--surface-border)] bg-background">
        <div className="mx-auto flex h-14 max-w-lg items-center gap-2 px-4">
          <button
            type="button"
            onClick={() => router.push('/deep-read')}
            className="shrink-0 text-subtext hover:text-foreground"
            aria-label="Back"
          >
            ←
          </button>
          <div className="min-w-0 flex-1 text-center">
            <p className="truncate font-semibold text-foreground">{formatDeepReadDisplayName(customName)}</p>
            <p className="text-xs text-subtext">{platform}</p>
          </div>
          <PromptCounter usage={eu} onUsageChange={() => void refreshUsage()} />
          <button
            type="button"
            className="flex h-8 w-8 shrink-0 items-center justify-center text-subtext hover:text-foreground"
            aria-label="Share"
            onClick={() => {
              void navigator.clipboard?.writeText(window.location.href);
              toast.success('Link copied');
            }}
          >
            <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m0 2.684l6.632 3.316m-6.632-6l6.632-3.316m0 0a3 3 0 105.367-2.684 3 3 0 00-5.367 2.684zm0 9.316a3 3 0 105.368 2.684 3 3 0 00-5.368-2.684z"
              />
            </svg>
          </button>
        </div>
      </header>

      {atLimit ? (
        <div className="shrink-0 px-4 pt-3">
          <div className="mx-auto max-w-lg">
            <OutOfPromptsBanner className="mb-0" />
          </div>
        </div>
      ) : null}

      <div className="shrink-0">
        <div className="mx-auto max-w-lg">
          <InterestLevelChip
            score={analysis.interest_level}
            onOpen={openAnalytics}
            variant="bar"
            history={record.interest_history ?? []}
          />
        </div>
      </div>

      <div
        className={showAnalytics ? 'pointer-events-none invisible' : 'flex min-h-0 flex-1 flex-col'}
        aria-hidden={showAnalytics}
      >
        <CharmChat
          deepReadId={deepReadId}
          customName={customName}
          platform={platform}
          analysisJson={analysis}
          initialMessages={(record.charm_messages ?? []) as CharmMessage[]}
          userPlan={plan}
          promptsRemaining={promptsRemaining}
          onPromptsUpdate={setPromptsRemaining}
          onCreditsConsumed={() => void afterAiCall()}
          onAnalysisUpdate={applyAnalysisUpdate}
          sessionLayout
        />
      </div>

      {/* Analytics slide-in */}
      {showAnalytics ? (
        <div
          data-deep-read-analytics
          className={`deep-read-analytics-overlay ${MOBILE_FRAME_OVERLAY_CLASS} overflow-y-auto ${
            analyticsExiting ? 'deep-read-slide-out' : 'deep-read-slide-in'
          }`}
        >
          <header className="deep-read-analytics-header sticky top-0 z-10 border-b border-[color:var(--surface-border)] bg-background px-4 py-3">
            <div className="mx-auto flex max-w-lg items-center gap-2">
              <button type="button" onClick={closeAnalytics} className="text-subtext hover:text-foreground">
                ←
              </button>
              <div className="flex-1 text-center">
                <p className="font-display text-lg font-semibold tracking-tight text-foreground">
                  Deep Read Analytics
                </p>
                <p className="text-xs font-medium text-subtext">{formatDeepReadDisplayName(customName)}</p>
              </div>
              <span className="w-6" />
            </div>
          </header>
          <DeepReadAnalytics
            analysis={analysis}
            record={record}
            plan={plan}
            deepReadId={deepReadId}
            onAddScreenshots={(files) => void runReanalysis(files)}
            uploading={isAnalyzing}
          />
        </div>
      ) : null}
    </div>
  );
}

export default function DeepReadSessionPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-background">
          <div className="skeleton h-12 w-48 rounded-lg" />
        </div>
      }
    >
      <DeepReadSessionContent />
    </Suspense>
  );
}
