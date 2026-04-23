'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';

import { CharacterCard } from '@/components/CharacterCard';
import { DeleteCharacterDialog } from '@/components/DeleteCharacterDialog';
import { useDevPreview } from '@/components/DevPreviewProvider';
import { TrainingStatus, type TrainingCharacter } from '@/components/TrainingStatus';
import { LIMITS } from '@/constants/limits';
import type { PlanTier } from '@/constants/plans';
import { formatApiErrorForToast, parseFetchJson } from '@/lib/api/parse-fetch-json';
import { createClient } from '@/lib/supabase/client';
import type { UsageCheckResult } from '@/lib/usage';

type CharacterRow = {
  id: string;
  name: string;
  platform: string;
  tags: string[] | null;
  selected_avatar: string;
  created_at: string;
  is_trained: boolean;
  // Optional columns — may not exist in older DB deployments
  last_trained_at?: string | null;
  training_screenshot_count?: number | null;
  personality_notes?: string | null;
};

type MessageRow = {
  id: string;
  character_id: string;
  their_message: string;
  chosen_response: string | null;
  created_at: string;
};

function latestByCharacter(messages: MessageRow[]): Map<string, MessageRow> {
  const map = new Map<string, MessageRow>();
  for (const m of messages) {
    if (!map.has(m.character_id)) {
      map.set(m.character_id, m);
    }
  }
  return map;
}

export default function DashboardView() {
  console.log('[Dashboard] component mounted');
  const router = useRouter();
  const supabase = createClient();
  const { overrideUsage, overridePlan } = useDevPreview();
  const [chars, setChars] = useState<CharacterRow[]>([]);
  const [latest, setLatest] = useState<Map<string, MessageRow>>(new Map());
  const [usage, setUsage] = useState<UsageCheckResult | null>(null);
  const [plan, setPlan] = useState<PlanTier>('free');
  const [loading, setLoading] = useState(true);
  const [deleteTarget, setDeleteTarget] = useState<{ id: string; name: string } | null>(null);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [userName, setUserName] = useState('');

  const activeProfiles = useMemo(() => chars.filter((c) => c.is_trained), [chars]);

  const load = useCallback(async () => {
    console.log('[Dashboard] load() called');
    try {
      const { data: { user }, error: authErr } = await supabase.auth.getUser();
      console.log('[Dashboard] auth result:', { userId: user?.id, authErr });

      if (authErr || !user) {
        router.replace('/login');
        return;
      }
      setUserName(user.email?.split('@')[0] ?? 'there');

      // Usage — non-critical, ignore failures
      try {
        const uRes = await fetch('/api/usage');
        if (uRes.ok) {
          const u = (await uRes.json()) as UsageCheckResult;
          setUsage(u);
          setPlan(u.plan);
        }
      } catch (uErr) {
        console.warn('[Dashboard] usage fetch failed (non-fatal):', uErr);
      }

      // Characters — select only columns that exist in every DB deployment
      console.log('[Dashboard] fetching characters…');
      const { data: characters, error: cErr } = await supabase
        .from('characters')
        .select('id, name, platform, tags, selected_avatar, created_at, is_trained, user_id')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });

      console.log('[Dashboard] characters result:', { count: characters?.length, cErr });

      if (cErr) {
        console.error('[Dashboard] characters query error:', cErr);
        // Still fall through so loading is cleared in finally
      }

      // Try to fetch optional columns separately — silently skip if they don't exist
      let enriched: CharacterRow[] = (characters ?? []) as CharacterRow[];
      try {
        const { data: extras, error: extErr } = await supabase
          .from('characters')
          .select('id, last_trained_at, training_screenshot_count, personality_notes')
          .eq('user_id', user.id);

        if (!extErr && extras) {
          const extraMap = new Map(extras.map((e) => [e.id as string, e]));
          enriched = enriched.map((c) => {
            const ex = extraMap.get(c.id) as Record<string, unknown> | undefined;
            return ex ? { ...c, last_trained_at: ex.last_trained_at as string | null ?? null, training_screenshot_count: ex.training_screenshot_count as number | null ?? null, personality_notes: ex.personality_notes as string | null ?? null } : c;
          });
        }
      } catch (extErr) {
        console.warn('[Dashboard] optional columns fetch failed (non-fatal):', extErr);
      }

      // Messages
      const { data: messages, error: mErr } = await supabase
        .from('messages')
        .select('id, character_id, their_message, chosen_response, created_at')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });

      if (mErr) console.warn('[Dashboard] messages query error (non-fatal):', mErr);

      setChars(enriched);
      setLatest(latestByCharacter((messages ?? []) as MessageRow[]));
      console.log('[Dashboard] load() complete, chars:', enriched.length);
    } catch (err) {
      console.error('[Dashboard] load() unhandled error:', err);
    } finally {
      // Always clear loading — no matter what happens above
      setLoading(false);
    }
  }, [router, supabase]);

  useEffect(() => {
    void load();
  }, [load]);

  // Show success toast when redirected back from Stripe
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    if (params.get('upgraded') === 'true') {
      toast.success('🎉 Welcome to CharmIQ! Your subscription is active.', { duration: 6000 });
      const url = new URL(window.location.href);
      url.searchParams.delete('upgraded');
      window.history.replaceState({}, '', url.toString());
    } else if (params.get('payment') === 'success') {
      toast.success('Payment successful! Welcome to CharmIQ.', { duration: 5000 });
      const url = new URL(window.location.href);
      url.searchParams.delete('payment');
      window.history.replaceState({}, '', url.toString());
    }
  }, []);

  const eu = overrideUsage(usage);
  const ep = overridePlan(plan);
  const maxChars = LIMITS[ep].maxCharacters;
  const atCharLimit =
    !eu?.isAdmin && Number.isFinite(maxChars) && chars.length >= maxChars;

  const trainingList: TrainingCharacter[] = chars.map((c) => ({
    id: c.id,
    name: c.name,
    is_trained: c.is_trained,
    last_trained_at: c.last_trained_at ?? null,
    training_screenshot_count: c.training_screenshot_count ?? null,
    personality_notes: c.personality_notes ?? null,
  }));

  const confirmDeleteCharacter = useCallback(async () => {
    if (!deleteTarget) return;
    const { id, name } = deleteTarget;
    setDeleteLoading(true);
    try {
      const res = await fetch(`/api/characters/${id}`, { method: 'DELETE' });
      const parsed = await parseFetchJson<{ ok?: boolean }>(res);
      if (!parsed.ok) {
        throw new Error(formatApiErrorForToast(parsed.error));
      }
      toast.success(`${name} deleted`);
      setChars((prev) => prev.filter((c) => c.id !== id));
      setLatest((prev) => {
        const next = new Map(prev);
        next.delete(id);
        return next;
      });
      setDeleteTarget(null);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Delete failed');
    } finally {
      setDeleteLoading(false);
    }
  }, [deleteTarget]);

  return (
    <div className="min-h-screen bg-background px-4 pb-24 pt-8">
      <DeleteCharacterDialog
        open={deleteTarget !== null}
        name={deleteTarget?.name ?? ''}
        loading={deleteLoading}
        onCancel={() => { if (!deleteLoading) setDeleteTarget(null); }}
        onConfirm={() => void confirmDeleteCharacter()}
      />

      <div className="mx-auto max-w-5xl">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-white">Hey, {userName}</h1>
            <p className="mt-0.5 text-sm text-subtext">Welcome back</p>
          </div>
          <div className="flex items-center gap-3">
            {eu && !eu.unlimited && eu.dailyLimit != null ? (
              <div className="rounded-full border border-white/10 bg-card px-3 py-1.5 text-xs text-subtext">
                <span className="text-white">{eu.usedToday}</span>/{eu.dailyLimit}
              </div>
            ) : eu?.unlimited ? (
              <div className="rounded-full border border-violet/30 bg-violet/10 px-3 py-1.5 text-xs text-violet">
                Unlimited
              </div>
            ) : null}
            <Link href="/settings" className="flex h-9 w-9 items-center justify-center rounded-full border border-white/10 text-subtext hover:text-white">
              <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
              </svg>
            </Link>
          </div>
        </div>

        {/* Search bar */}
        <div className="mt-5">
          <div className="flex items-center gap-3 rounded-xl border border-white/5 bg-card px-4 py-3">
            <svg className="h-4 w-4 text-subtext" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
            <input
              type="text"
              placeholder="Search profiles..."
              className="flex-1 bg-transparent text-sm text-white outline-none placeholder:text-subtext/50"
            />
          </div>
        </div>

        {/* Upgrade banner — slim strip */}
        {ep === 'free' && !eu?.isAdmin ? (
          <div className="mt-4 flex h-10 items-center justify-between rounded-xl border border-violet/25 bg-[#1a1025] px-4">
            <p className="text-xs text-subtext">✦ Upgrade to Pro — Unlock unlimited responses</p>
            <Link href="/upgrade" className="text-xs font-semibold text-violet transition hover:text-violet/80">
              Upgrade →
            </Link>
          </div>
        ) : null}

        {/* Quick actions */}
        <div className="mt-6 grid grid-cols-2 gap-3">
          <Link
            href={atCharLimit ? '/upgrade' : '/create'}
            className="rounded-2xl border border-white/[0.06] bg-card p-4 shadow-card transition hover:border-violet/30"
          >
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet/10">
              <svg className="h-5 w-5 text-violet" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
              </svg>
            </div>
            <p className="mt-3 text-sm font-semibold text-white">New Profile</p>
            <p className="mt-0.5 text-xs text-subtext">Create a character</p>
          </Link>
          <Link
            href="/paraphrase"
            className="rounded-2xl border border-white/[0.06] bg-card p-4 shadow-card transition hover:border-violet/30"
          >
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet/10">
              <svg className="h-5 w-5 text-violet" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M16.862 4.487l1.687-1.688a1.875 1.875 0 112.652 2.652L10.582 16.07a4.5 4.5 0 01-1.897 1.13L6 18l.8-2.685a4.5 4.5 0 011.13-1.897l8.932-8.931zm0 0L19.5 7.125M18 14v4.75A2.25 2.25 0 0115.75 21H5.25A2.25 2.25 0 013 18.75V8.25A2.25 2.25 0 015.25 6H10" />
              </svg>
            </div>
            <p className="mt-3 text-sm font-semibold text-white">Paraphraser</p>
            <p className="mt-0.5 text-xs text-subtext">Rephrase in your style</p>
          </Link>
          <Link
            href="/pickup"
            className="col-span-2 flex items-center gap-4 rounded-2xl border border-white/[0.06] bg-card p-4 shadow-card transition hover:border-violet/30"
          >
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-violet/10">
              <svg className="h-5 w-5 text-violet" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M9.813 15.904L9 18.75l-.813-2.846a4.5 4.5 0 00-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 003.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 003.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 00-3.09 3.09zM18.259 8.715L18 9.75l-.259-1.035a3.375 3.375 0 00-2.455-2.456L14.25 6l1.036-.259a3.375 3.375 0 002.455-2.456L18 2.25l.259 1.035a3.375 3.375 0 002.456 2.456L21.75 6l-1.035.259a3.375 3.375 0 00-2.456 2.456z" />
              </svg>
            </div>
            <div>
              <div className="flex items-center gap-2">
                <p className="text-sm font-semibold text-white">Pickup Lines</p>
                <span className="rounded-full bg-amber-400/15 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider text-amber-400">In Dev</span>
              </div>
              <p className="text-xs text-subtext">Upload her profile — AI writes your opener</p>
            </div>
            <svg className="ml-auto h-4 w-4 text-subtext" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
            </svg>
          </Link>
        </div>

        {/* Training status */}
        <TrainingStatus
          characters={trainingList}
          onRetrained={() => void load()}
          onDeleteRequest={(c) => setDeleteTarget({ id: c.id, name: c.name })}
        />

        {/* Active profiles */}
        <div className="mt-8">
          <h2 className="text-base font-semibold text-white">Active Profiles</h2>
        </div>

        {loading ? (
          <div className="mt-4 grid grid-cols-2 gap-3">
            {[1, 2].map((k) => (
              <div key={k} className="skeleton h-44 rounded-2xl" />
            ))}
          </div>
        ) : chars.length === 0 ? (
          <div className="mt-6 rounded-2xl border border-dashed border-white/10 bg-card p-10 text-center">
            <p className="text-base font-medium text-white">Create your first profile</p>
            <p className="mt-2 text-sm text-subtext">
              Upload training data so CharmIQ learns their texting style.
            </p>
            <Link
              href="/create"
              className="mt-6 inline-block rounded-xl bg-accent px-6 py-2.5 text-sm font-bold text-black"
            >
              Get started
            </Link>
          </div>
        ) : activeProfiles.length === 0 ? (
          <div className="mt-6 rounded-2xl border border-dashed border-amber-400/20 bg-card p-8 text-center">
            <p className="text-sm font-medium text-white">No active profiles yet</p>
            <p className="mt-2 text-sm text-subtext">
              When you finish training, profiles appear here. See <span className="text-white/80">Needs training</span> above.
            </p>
          </div>
        ) : (
          <div className="mt-4 grid grid-cols-2 gap-3">
            {activeProfiles.map((c) => {
              const lm = latest.get(c.id);
              const preview = lm?.their_message ? lm.their_message.slice(0, 120) : null;
              const status: 'Your Turn' | 'Waiting' =
                lm && !lm.chosen_response ? 'Your Turn' : lm ? 'Waiting' : 'Your Turn';
              const summary = c.personality_notes?.trim()
                ? c.personality_notes.trim().slice(0, 140) + (c.personality_notes.length > 140 ? '...' : '')
                : null;
              return (
                <CharacterCard
                  key={c.id}
                  id={c.id}
                  name={c.name}
                  platform={c.platform}
                  tags={c.tags}
                  lastPreview={preview}
                  status={status}
                  selectedAvatarId={c.selected_avatar}
                  isTrained={c.is_trained}
                  trainingScreenshotCount={c.training_screenshot_count ?? null}
                  lastTrainedAt={c.last_trained_at ?? null}
                  personalitySummary={summary}
                  onDeleteClick={() => setDeleteTarget({ id: c.id, name: c.name })}
                />
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
