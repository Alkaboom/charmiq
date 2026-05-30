'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';

import { AnalyticsPageView } from '@/components/AnalyticsPageView';
import { DashboardShortcutRow } from '@/components/dashboard/DashboardShortcutRow';
import { ProfileListRow } from '@/components/dashboard/ProfileListRow';
import { DeleteCharacterDialog } from '@/components/DeleteCharacterDialog';
import { useDevPreview } from '@/components/DevPreviewProvider';
import { PromptCounter } from '@/components/PromptCounter';
import { TrainingStatus, type TrainingCharacter } from '@/components/TrainingStatus';
import { UpgradeBanner } from '@/components/UpgradeBanner';
import { LIMITS } from '@/constants/limits';
import type { PlanTier } from '@/constants/plans';
import { formatApiErrorForToast, parseFetchJson } from '@/lib/api/parse-fetch-json';
import { createClient } from '@/lib/supabase/client';
import { ANALYTICS_EVENTS } from '@/lib/analytics-events';
import { DASHBOARD_LIST, DASHBOARD_LIST_DIVIDE, DASHBOARD_SECTION_LABEL } from '@/lib/dashboard-ui';
import type { UsageCheckResult } from '@/lib/usage-core';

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
    try {
      const { data: { user }, error: authErr } = await supabase.auth.getUser();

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
      const { data: characters, error: cErr } = await supabase
        .from('characters')
        .select('id, name, platform, tags, selected_avatar, created_at, is_trained, user_id')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });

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

  const iconStroke = (
    <svg className="h-[18px] w-[18px]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
    </svg>
  );

  return (
    <div className="min-h-screen bg-background px-4 pb-24 pt-10">
      <AnalyticsPageView event={ANALYTICS_EVENTS.dashboardView} />
      <DeleteCharacterDialog
        open={deleteTarget !== null}
        name={deleteTarget?.name ?? ''}
        loading={deleteLoading}
        onCancel={() => { if (!deleteLoading) setDeleteTarget(null); }}
        onConfirm={() => void confirmDeleteCharacter()}
      />

      <div className="mx-auto max-w-lg">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h1 className="font-display text-2xl font-semibold tracking-tight text-foreground">Hey, {userName}</h1>
            <p className="mt-1 text-sm text-subtext">Welcome back</p>
          </div>
          <div className="flex shrink-0 items-center gap-2 pt-0.5">
            <PromptCounter usage={eu} />
            <Link
              href="/settings"
              className="flex h-9 w-9 items-center justify-center rounded-full border border-[color:var(--surface-border)] text-subtext transition hover:text-foreground"
              aria-label="Settings"
            >
              <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
              </svg>
            </Link>
          </div>
        </div>

        <UpgradeBanner usage={eu} plan={ep} />

        <section className="mt-8">
          <h2 className={DASHBOARD_SECTION_LABEL}>Shortcuts</h2>
          <div className={`mt-2 ${DASHBOARD_LIST} ${DASHBOARD_LIST_DIVIDE}`}>
            <DashboardShortcutRow
              href={atCharLimit ? '/upgrade' : '/create'}
              title="New profile"
              subtitle="Create a character"
              icon={iconStroke}
            />
            <DashboardShortcutRow
              href="/paraphrase"
              title="Paraphrase"
              subtitle="Rephrase in your style"
              icon={
                <svg className="h-[18px] w-[18px]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M16.862 4.487l1.687-1.688a1.875 1.875 0 112.652 2.652L10.582 16.07a4.5 4.5 0 01-1.897 1.13L6 18l.8-2.685a4.5 4.5 0 011.13-1.897l8.932-8.931zm0 0L19.5 7.125M18 14v4.75A2.25 2.25 0 0115.75 21H5.25A2.25 2.25 0 013 18.75V8.25A2.25 2.25 0 015.25 6H10" />
                </svg>
              }
            />
            <DashboardShortcutRow
              onClick={() => router.push('/deep-read')}
              title="Deep Read"
              subtitle="Analyze conversation psychology"
              icon={
                <svg className="h-[18px] w-[18px]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z" />
                </svg>
              }
            />
            <DashboardShortcutRow
              href="/pickup"
              title="Pickup lines"
              subtitle="AI openers from her profile"
              badge="In dev"
              icon={
                <svg className="h-[18px] w-[18px]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M9.813 15.904L9 18.75l-.813-2.846a4.5 4.5 0 00-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 003.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 003.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 00-3.09 3.09z" />
                </svg>
              }
            />
          </div>
        </section>

        <TrainingStatus
          characters={trainingList}
          onRetrained={() => void load()}
          onDeleteRequest={(c) => setDeleteTarget({ id: c.id, name: c.name })}
        />

        <section className="mt-10">
          <h2 className={DASHBOARD_SECTION_LABEL}>Active profiles</h2>

          {loading ? (
            <div className={`mt-2 ${DASHBOARD_LIST} ${DASHBOARD_LIST_DIVIDE}`}>
              {[1, 2, 3].map((k) => (
                <div key={k} className="flex items-center gap-3 px-4 py-3.5">
                  <div className="skeleton h-11 w-11 shrink-0 rounded-full" />
                  <div className="flex-1 space-y-2">
                    <div className="skeleton h-3 w-28 rounded" />
                    <div className="skeleton h-2.5 w-40 rounded" />
                  </div>
                </div>
              ))}
            </div>
          ) : chars.length === 0 ? (
            <div className="mt-3 rounded-2xl border border-dashed border-[color:var(--surface-border)] bg-card px-6 py-10 text-center">
              <p className="text-sm font-medium text-foreground">Create your first profile</p>
              <p className="mt-2 text-sm text-subtext">
                Upload training data so CharmIQ learns their texting style.
              </p>
              <Link
                href="/create"
                className="mt-6 inline-block rounded-xl bg-[color:var(--theme-accent)] px-6 py-2.5 text-sm font-medium text-white transition hover:brightness-110"
              >
                Get started
              </Link>
            </div>
          ) : activeProfiles.length === 0 ? (
            <p className="mt-3 text-sm text-subtext">
              No active profiles yet. Finish training in the section above.
            </p>
          ) : (
            <div className={`mt-2 ${DASHBOARD_LIST} ${DASHBOARD_LIST_DIVIDE}`}>
              {activeProfiles.map((c) => {
                const lm = latest.get(c.id);
                const preview = lm?.their_message ? lm.their_message.slice(0, 80) : null;
                const status: 'Your Turn' | 'Waiting' =
                  lm && !lm.chosen_response ? 'Your Turn' : lm ? 'Waiting' : 'Your Turn';
                return (
                  <ProfileListRow
                    key={c.id}
                    id={c.id}
                    name={c.name}
                    platform={c.platform}
                    tags={c.tags}
                    lastPreview={preview}
                    status={status}
                    isTrained={c.is_trained}
                    onDeleteClick={() => setDeleteTarget({ id: c.id, name: c.name })}
                  />
                );
              })}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
