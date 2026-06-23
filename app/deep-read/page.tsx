'use client';

import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';

import { DeepReadAnalyzingScreen } from '@/components/deep-read/DeepReadAnalyzingScreen';
import { DeepReadAvatar } from '@/components/deep-read/DeepReadAvatar';
import { InterestScorePill } from '@/components/deep-read/InterestScorePill';
import { InterestTrendBadge } from '@/components/deep-read/InterestTrendBadge';
import { DashboardShortcutRow } from '@/components/dashboard/DashboardShortcutRow';
import { OutOfPromptsBanner } from '@/components/OutOfPromptsBanner';
import { PromptCounter } from '@/components/PromptCounter';
import { fileToBase64, normalizeImageMediaType } from '@/lib/browser-image';
import { DASHBOARD_LIST, DASHBOARD_LIST_DIVIDE, DASHBOARD_SECTION_LABEL } from '@/lib/dashboard-ui';
import {
  DEEP_READ_LABEL,
  DEEP_READ_PLATFORMS,
  formatDeepReadDisplayName,
  formatDaysAgo,
  readSessionMeta,
} from '@/lib/deep-read-ui';
import { normalizeInterestHistory } from '@/lib/deep-read-interest';
import { normalizeDeepReadAnalysis } from '@/lib/deep-read-normalize';
import { MOBILE_FRAME_OVERLAY_CLASS } from '@/lib/mobile-shell';
import { phCapture } from '@/lib/posthog-client';
import { createClient } from '@/lib/supabase/client';
import { useUsageGate } from '@/lib/use-usage-gate';

type RecentRow = {
  id: string;
  custom_name: string;
  platform: string;
  updated_at: string;
  interest_level: number;
  interest_history: ReturnType<typeof normalizeInterestHistory>;
};

export default function DeepReadEntryPage() {
  const router = useRouter();
  const supabase = createClient();
  const { eu, usageLoading, atLimit, refreshUsage } = useUsageGate({ autoPaywall: false });

  const [recent, setRecent] = useState<RecentRow[]>([]);
  const [loadingRecent, setLoadingRecent] = useState(true);
  const [showNewChat, setShowNewChat] = useState(false);
  const [customName, setCustomName] = useState('');
  const [platform, setPlatform] = useState<string>('Instagram');
  const [files, setFiles] = useState<File[]>([]);
  const [previewUrls, setPreviewUrls] = useState<string[]>([]);
  const [description, setDescription] = useState('');
  const [analyzing, setAnalyzing] = useState(false);

  const loadRecent = useCallback(async () => {
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) {
        router.replace('/login');
        return;
      }

      const { data: reads, error } = await supabase
        .from('deep_reads')
        .select('id, analysis_json, updated_at, interest_history')
        .eq('user_id', user.id)
        .not('analysis_json', 'is', null)
        .order('updated_at', { ascending: false })
        .limit(30);

      if (error) {
        console.warn('[DeepRead] recent list failed:', error.message);
        setRecent([]);
        return;
      }

      const items: RecentRow[] = (reads ?? []).flatMap((r) => {
        try {
          const row = r as {
            id: string;
            updated_at: string;
            analysis_json: unknown;
            interest_history?: unknown;
          };
          const analysis = normalizeDeepReadAnalysis(row.analysis_json);
          const session = readSessionMeta(analysis);
          return [
            {
              id: row.id,
              custom_name: session.custom_name,
              platform: session.platform,
              updated_at: row.updated_at,
              interest_level: analysis.interest_level,
              interest_history: normalizeInterestHistory(row.interest_history),
            },
          ];
        } catch {
          return [];
        }
      });

      setRecent(items);
    } catch (e) {
      console.warn('[DeepRead] loadRecent failed:', e);
      setRecent([]);
    } finally {
      setLoadingRecent(false);
    }
  }, [router, supabase]);

  useEffect(() => {
    void loadRecent();
  }, [loadRecent]);

  const resetNewChat = () => {
    previewUrls.forEach((u) => URL.revokeObjectURL(u));
    setCustomName('');
    setPlatform('Instagram');
    setFiles([]);
    setPreviewUrls([]);
    setDescription('');
    setShowNewChat(false);
  };

  const removeFile = (index: number) => {
    URL.revokeObjectURL(previewUrls[index]!);
    setFiles((f) => f.filter((_, i) => i !== index));
    setPreviewUrls((p) => p.filter((_, i) => i !== index));
  };

  const runAnalysis = async () => {
    const name = customName.trim();
    if (!name) {
      toast.error('Enter their name');
      return;
    }
    if (atLimit) {
      return;
    }
    if (files.length < 1) {
      toast.error('Upload at least one screenshot');
      return;
    }

    setAnalyzing(true);
    try {
      const screenshots = await Promise.all(
        files.map(async (f) => ({
          base64: await fileToBase64(f),
          mimeType: normalizeImageMediaType(f),
        })),
      );

      const tags: string[] = [];
      const desc = description.trim();
      if (desc) tags.push(`Additional context from user: ${desc}`);

      const res = await fetch('/api/deep-read', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customName: name,
          platform,
          screenshots,
          tags,
        }),
      });

      if (res.status === 402) {
        setAnalyzing(false);
        void refreshUsage();
        return;
      }
      if (!res.ok) {
        const err = (await res.json()) as { error?: string };
        throw new Error(err.error ?? 'Analysis failed');
      }

      void refreshUsage();
      const data = (await res.json()) as { record: { id: string } };
      phCapture('deep_read_run', { platform, screenshot_count: files.length });
      previewUrls.forEach((u) => URL.revokeObjectURL(u));
      router.push(`/deep-read/${data.record.id}`);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Could not analyze');
      setAnalyzing(false);
    }
  };

  if (analyzing) {
    return <DeepReadAnalyzingScreen subjectName={customName.trim() || undefined} />;
  }

  if (usageLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background text-subtext">
        Loading…
      </div>
    );
  }

  return (
    <div className="relative flex h-full min-h-0 flex-col bg-background px-4 pb-4 pt-4">
      <div className="mx-auto w-full max-w-lg">
        <div className="flex items-start justify-between gap-3">
          <h1 className="font-display text-lg font-semibold tracking-tight text-foreground">Deep Read</h1>
          <PromptCounter usage={eu} />
        </div>

        {atLimit ? <div className="mt-4"><OutOfPromptsBanner /></div> : null}

        <section className="mt-4">
          <div className={`${DASHBOARD_LIST} ${DASHBOARD_LIST_DIVIDE}`}>
            <DashboardShortcutRow
              title={atLimit ? 'Out of prompts — Upgrade' : 'New Chat'}
              subtitle="Analyze screenshots with Charm"
              disabled={atLimit}
              onClick={() => {
                if (atLimit) return;
                setShowNewChat(true);
              }}
              icon={
                <svg className="h-[18px] w-[18px]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
                </svg>
              }
            />
          </div>
        </section>

        <section className="mt-8">
          <h2 className={DASHBOARD_SECTION_LABEL}>Recent</h2>

          {loadingRecent ? (
            <div className={`mt-2 ${DASHBOARD_LIST} ${DASHBOARD_LIST_DIVIDE}`}>
              {[1, 2, 3].map((k) => (
                <div key={k} className="flex items-center gap-3 px-4 py-3.5">
                  <div className="skeleton h-10 w-10 shrink-0 rounded-full" />
                  <div className="min-w-0 flex-1 space-y-2">
                    <div className="skeleton h-3 w-24 rounded" />
                    <div className="skeleton h-3 w-36 rounded" />
                  </div>
                </div>
              ))}
            </div>
          ) : recent.length === 0 ? (
            <div className={`mt-2 ${DASHBOARD_LIST} border-dashed p-8 text-center`}>
              <p className="text-sm font-medium text-foreground">No Deep Reads yet</p>
              <p className="mt-1 text-xs text-subtext">Tap New Chat to analyze a conversation.</p>
            </div>
          ) : (
            <div className={`mt-2 ${DASHBOARD_LIST} ${DASHBOARD_LIST_DIVIDE}`}>
              {recent.map((row) => (
                <button
                  key={row.id}
                  type="button"
                  onClick={() => router.push(`/deep-read/${row.id}`)}
                  className="flex w-full items-center gap-3 px-4 py-3.5 text-left transition-colors hover:bg-[color:var(--input-bg)] active:opacity-90"
                >
                  <DeepReadAvatar name={row.custom_name} />
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center justify-between gap-2">
                      <span className="truncate text-sm font-medium text-foreground">
                        {formatDeepReadDisplayName(row.custom_name)}
                      </span>
                      <InterestScorePill score={row.interest_level} />
                    </span>
                    <span className="mt-0.5 flex items-center gap-1.5 truncate text-xs text-subtext">
                      <span className="truncate">
                        {row.platform} · {formatDaysAgo(row.updated_at)}
                      </span>
                      <InterestTrendBadge history={row.interest_history} />
                    </span>
                  </span>
                  <svg className="h-4 w-4 shrink-0 text-subtext/70" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
                  </svg>
                </button>
              ))}
            </div>
          )}
        </section>
      </div>

      {showNewChat ? (
        <div className={`${MOBILE_FRAME_OVERLAY_CLASS} z-[70]`}>
          <header className="shrink-0 border-b border-[color:var(--surface-border)] px-4 py-3">
            <div className="mx-auto flex max-w-lg items-center gap-3">
              <button type="button" onClick={resetNewChat} className="text-subtext hover:text-foreground">
                ←
              </button>
              <h2 className="font-display flex-1 text-center text-lg font-semibold tracking-tight text-foreground">
                New Chat
              </h2>
              <PromptCounter usage={eu} onUsageChange={() => void refreshUsage()} />
            </div>
          </header>

          <div className="mx-auto w-full max-w-lg flex-1 space-y-4 overflow-y-auto px-4 py-5">
            <div>
              <label className={DEEP_READ_LABEL} htmlFor="dr-name">
                Their name
              </label>
              <input
                id="dr-name"
                type="text"
                value={customName}
                onChange={(e) => setCustomName(e.target.value)}
                placeholder="e.g. Bella, Jake, Sofia"
                className="mt-2 w-full rounded-xl border border-white/[0.08] bg-[#1a1a1a] px-3 py-2.5 text-sm font-medium text-white/90 outline-none placeholder:text-white/30 focus:border-violet/40"
              />
            </div>

            <div>
              <p className={DEEP_READ_LABEL}>Platform (optional)</p>
              <div className="mt-2 flex flex-wrap gap-2">
                {DEEP_READ_PLATFORMS.map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => setPlatform(p)}
                    className={`rounded-full px-3 py-1.5 text-xs font-semibold transition ${
                      platform === p
                        ? 'bg-[color:var(--theme-accent)] text-white'
                        : 'border border-[color:var(--surface-border)] bg-[color:var(--input-bg)] text-subtext hover:border-[color:var(--theme-accent)]/30'
                    }`}
                  >
                    {p}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <p className={DEEP_READ_LABEL}>Upload 1 to 5 screenshots</p>
              {files.length === 0 ? (
                <label className="mt-2 flex cursor-pointer flex-col items-center rounded-xl border border-dashed border-[color:var(--surface-border)] bg-[color:var(--input-bg)] px-4 py-8 text-center transition hover:border-[color:var(--theme-accent)]/30">
                  <svg
                    className="h-8 w-8 text-[color:var(--theme-accent)]"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                    strokeWidth={1.75}
                    aria-hidden
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M23 19a2 2 0 01-2 2H3a2 2 0 01-2-2V8a2 2 0 012-2h4l2-3h6l2 3h4a2 2 0 012 2z"
                    />
                    <circle cx="12" cy="13" r="4" />
                  </svg>
                  <span className="mt-2 text-sm font-semibold text-foreground">Choose screenshots</span>
                  <input
                    type="file"
                    accept="image/*"
                    multiple
                    className="hidden"
                    onChange={(e) => {
                      const picked = Array.from(e.target.files ?? []).slice(0, 5);
                      previewUrls.forEach((u) => URL.revokeObjectURL(u));
                      setFiles(picked);
                      setPreviewUrls(picked.map((f) => URL.createObjectURL(f)));
                      if (picked.length > 0) {
                        phCapture('screenshot_uploaded', { surface: 'deep_read', count: picked.length });
                      }
                    }}
                  />
                </label>
              ) : (
                <div className="mt-2 flex flex-wrap gap-2">
                  {previewUrls.map((src, i) => (
                    <div key={src} className="relative">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={src} alt="" className="h-24 w-16 rounded-lg border border-white/10 object-cover" />
                      <button
                        type="button"
                        onClick={() => removeFile(i)}
                        className="absolute -right-1 -top-1 flex h-5 w-5 items-center justify-center rounded-full bg-black/80 text-xs text-white"
                      >
                        ×
                      </button>
                    </div>
                  ))}
                  {files.length < 5 ? (
                    <label className="flex h-24 w-16 cursor-pointer items-center justify-center rounded-lg border border-dashed border-[color:var(--surface-border)] bg-[color:var(--input-bg)] text-xl text-subtext hover:border-[color:var(--theme-accent)]/30">
                      +
                      <input
                        type="file"
                        accept="image/*"
                        multiple
                        className="hidden"
                        onChange={(e) => {
                          const picked = Array.from(e.target.files ?? []).slice(0, 5 - files.length);
                          setFiles((prev) => [...prev, ...picked].slice(0, 5));
                          setPreviewUrls((prev) => [
                            ...prev,
                            ...picked.map((f) => URL.createObjectURL(f)),
                          ]);
                          if (picked.length > 0) {
                            phCapture('screenshot_uploaded', { surface: 'deep_read', count: picked.length });
                          }
                        }}
                      />
                    </label>
                  ) : null}
                </div>
              )}
            </div>

            <div>
              <label className={DEEP_READ_LABEL} htmlFor="dr-desc">
                Description (optional)
              </label>
              <textarea
                id="dr-desc"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Add any context Charm should know. How you met, what happened, the vibe, anything..."
                rows={4}
                className="mt-2 min-h-[80px] max-h-40 w-full resize-y rounded-xl border border-[color:var(--surface-border)] bg-[color:var(--input-bg)] px-3 py-3 text-sm font-medium leading-relaxed text-foreground outline-none placeholder:text-subtext focus:border-[color:var(--theme-accent)]/40"
              />
            </div>
          </div>

          <div
            className="shrink-0 border-t border-[color:var(--surface-border)] bg-background px-4 pt-3"
            style={{ paddingBottom: 'max(0.75rem, env(safe-area-inset-bottom, 0.75rem))' }}
          >
            <div className="mx-auto max-w-lg">
              <button
                type="button"
                disabled={analyzing || atLimit || files.length < 1 || !customName.trim()}
                onClick={() => void runAnalysis()}
                className="w-full rounded-xl bg-[color:var(--theme-accent)] py-3 text-sm font-bold text-white transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {atLimit ? 'Out of prompts — Upgrade' : analyzing ? 'Analyzing…' : 'Analyze with Charm'}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
