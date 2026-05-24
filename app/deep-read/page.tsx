'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';

import { DeepReadAnalyzingScreen } from '@/components/deep-read/DeepReadAnalyzingScreen';
import { InterestTrendBadge } from '@/components/deep-read/InterestTrendBadge';
import { PaywallModal } from '@/components/PaywallModal';
import { PromptCounter } from '@/components/PromptCounter';
import { useDevPreview } from '@/components/DevPreviewProvider';
import { fileToBase64, normalizeImageMediaType } from '@/lib/browser-image';
import {
  avatarGradient,
  DEEP_READ_CARD_STYLE,
  DEEP_READ_LABEL,
  DEEP_READ_PLATFORMS,
  formatDaysAgo,
  readSessionMeta,
} from '@/lib/deep-read-ui';
import { normalizeInterestHistory } from '@/lib/deep-read-interest';
import { normalizeDeepReadAnalysis } from '@/lib/deep-read-normalize';
import { interestScoreColorClass } from '@/lib/deep-read-tier';
import { createClient } from '@/lib/supabase/client';
import type { UsageCheckResult } from '@/lib/usage';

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
  const { overrideUsage } = useDevPreview();

  const [recent, setRecent] = useState<RecentRow[]>([]);
  const [loadingRecent, setLoadingRecent] = useState(true);
  const [showNewChat, setShowNewChat] = useState(false);

  const [customName, setCustomName] = useState('');
  const [platform, setPlatform] = useState<string>('Instagram');
  const [files, setFiles] = useState<File[]>([]);
  const [previewUrls, setPreviewUrls] = useState<string[]>([]);
  const [description, setDescription] = useState('');
  const [analyzing, setAnalyzing] = useState(false);
  const [usage, setUsage] = useState<UsageCheckResult | null>(null);
  const [paywall, setPaywall] = useState(false);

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
    void (async () => {
      const uRes = await fetch('/api/usage');
      if (uRes.ok) setUsage((await uRes.json()) as UsageCheckResult);
    })();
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

  const eu = overrideUsage(usage);
  const isFreeUser = eu?.plan === 'free';
  const atLimit = isFreeUser || Boolean(eu && !eu.unlimited && eu.allowed === false);

  const runAnalysis = async () => {
    const name = customName.trim();
    if (!name) {
      toast.error('Enter their name');
      return;
    }
    if (atLimit) {
      setPaywall(true);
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
        setPaywall(true);
        setAnalyzing(false);
        return;
      }
      if (!res.ok) {
        const err = (await res.json()) as { error?: string };
        throw new Error(err.error ?? 'Analysis failed');
      }

      const data = (await res.json()) as { record: { id: string } };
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

  return (
    <div className="min-h-screen bg-background">
      <PaywallModal open={paywall} onClose={() => setPaywall(false)} isFreeUser={isFreeUser} />

      <header className="fixed top-0 z-50 w-full border-b border-white/[0.06] bg-[#0a0a0a]/95 px-4 py-3 backdrop-blur-md">
        <div className="mx-auto flex max-w-lg items-center gap-3">
          <Link href="/dashboard" className="text-subtext hover:text-foreground" aria-label="Back">
            ←
          </Link>
          <h1 className="flex-1 text-xl font-bold text-white">Deep Read</h1>
          <PromptCounter usage={eu} />
        </div>
      </header>

      <div className="mx-auto max-w-lg px-4 pb-24 pt-[4.5rem]">
        {atLimit ? (
          <div className="mb-5 rounded-2xl border border-red-500/20 bg-red-500/5 px-4 py-3">
            <div className="flex items-center gap-3">
              <div className="flex-1">
                <p className="text-sm font-semibold text-white">You&apos;ve run out of prompts for today</p>
                <p className="mt-0.5 text-xs text-subtext">Upgrade to keep writing messages.</p>
              </div>
              <Link
                href="/upgrade"
                className="shrink-0 rounded-xl bg-red-500 px-5 py-2.5 text-xs font-bold text-white shadow-lg shadow-red-500/20 transition hover:bg-red-400"
              >
                Upgrade Now
              </Link>
            </div>
          </div>
        ) : null}

        <button
          type="button"
          onClick={() => {
            if (atLimit) {
              setPaywall(true);
              return;
            }
            setShowNewChat(true);
          }}
          disabled={atLimit}
          className="flex w-full items-center justify-center gap-2 rounded-2xl bg-violet py-3.5 text-sm font-bold text-white transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <span className="text-lg leading-none">+</span>
          {atLimit ? 'Out of prompts — Upgrade' : 'New Chat'}
        </button>

        <h2 className="mt-8 text-sm font-semibold uppercase tracking-wide text-white/40">Recent</h2>

        {loadingRecent ? (
          <div className="mt-3 space-y-3">
            {[1, 2].map((k) => (
              <div key={k} className="skeleton h-[72px] rounded-2xl" />
            ))}
          </div>
        ) : recent.length === 0 ? (
          <div
            className="mt-3 rounded-2xl border border-dashed border-white/10 bg-[#141414] p-6 text-center"
            style={DEEP_READ_CARD_STYLE}
          >
            <p className="text-sm text-white/50">No chats yet. Tap New Chat to start.</p>
          </div>
        ) : (
          <div className="mt-3 space-y-2">
            {recent.map((row) => {
              const initial = row.custom_name.charAt(0).toUpperCase();
              return (
                <button
                  key={row.id}
                  type="button"
                  onClick={() => router.push(`/deep-read/${row.id}`)}
                  className="flex w-full items-center gap-3 rounded-2xl border border-white/[0.06] bg-[#141414] p-3.5 text-left transition hover:border-violet/30"
                  style={DEEP_READ_CARD_STYLE}
                >
                  <div
                    className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-sm font-bold text-white"
                    style={{ background: avatarGradient(row.custom_name) }}
                  >
                    {initial}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-semibold text-white">{row.custom_name}</p>
                    <p className="text-xs text-white/40">
                      {formatDaysAgo(row.updated_at)} · {row.platform}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <InterestTrendBadge history={row.interest_history} />
                    <span className={`text-sm font-bold ${interestScoreColorClass(row.interest_level)}`}>
                      {row.interest_level}%
                    </span>
                    <span className="text-white/30">›</span>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {showNewChat ? (
        <div className="fixed inset-0 z-[70] flex flex-col bg-[#0a0a0a]">
          <header className="shrink-0 border-b border-white/[0.06] px-4 py-3">
            <div className="mx-auto flex max-w-lg items-center gap-3">
              <button type="button" onClick={resetNewChat} className="text-subtext hover:text-foreground">
                ←
              </button>
              <h2 className="flex-1 text-center text-lg font-bold text-white">New Chat</h2>
              <span className="w-6" />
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
                        ? 'bg-violet text-white'
                        : 'border border-white/10 bg-[#1a1a1a] text-white/60 hover:border-violet/30'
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
                <label className="mt-2 flex cursor-pointer flex-col items-center rounded-xl border border-dashed border-white/10 bg-[#1a1a1a] px-4 py-8 text-center transition hover:border-violet/30">
                  <span className="text-2xl">📷</span>
                  <span className="mt-2 text-sm font-semibold text-white/70">Choose screenshots</span>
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
                    <label className="flex h-24 w-16 cursor-pointer items-center justify-center rounded-lg border border-dashed border-white/10 bg-[#1a1a1a] text-xl text-white/40 hover:border-violet/30">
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
                className="mt-2 min-h-[80px] max-h-40 w-full resize-y rounded-xl border border-white/[0.08] bg-[#1a1a1a] px-3 py-3 text-sm font-medium leading-relaxed text-white/80 outline-none placeholder:text-white/30 focus:border-violet/40"
              />
            </div>
          </div>

          <div
            className="shrink-0 border-t border-white/[0.06] bg-[#0a0a0a] px-4 pt-3"
            style={{ paddingBottom: 'max(1rem, env(safe-area-inset-bottom, 1rem))' }}
          >
            <div className="mx-auto max-w-lg">
              <button
                type="button"
                disabled={analyzing || atLimit || files.length < 1 || !customName.trim()}
                onClick={() => void runAnalysis()}
                className="w-full rounded-xl bg-violet py-3 text-sm font-bold text-white transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50"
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
