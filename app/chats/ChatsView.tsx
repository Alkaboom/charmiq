'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';

import { PromptCounter } from '@/components/PromptCounter';
import { createClient } from '@/lib/supabase/client';
import { getCharEmojiFromStorage } from '@/lib/character-emoji';
import { DASHBOARD_LIST, DASHBOARD_LIST_DIVIDE } from '@/lib/dashboard-ui';
import { useUsageGate } from '@/lib/use-usage-gate';

type CharacterRow = {
  id: string;
  name: string;
  platform: string;
  selected_avatar: string;
  created_at: string;
  is_trained: boolean;
};

type MessageRow = {
  id: string;
  character_id: string;
  their_message: string;
  chosen_response: string | null;
  created_at: string;
};

type ChatThread = {
  id: string;
  name: string;
  platform: string;
  emoji: string;
  lastPreview: string;
  lastAt: string;
  unread: boolean;
};

function formatTimeAgo(iso: string): string {
  const now = Date.now();
  const then = new Date(iso).getTime();
  const diff = Math.max(0, now - then);
  const min = 60_000;
  const hour = 60 * min;
  const day = 24 * hour;
  const week = 7 * day;

  if (diff < min) return 'now';
  if (diff < hour) return `${Math.floor(diff / min)}m`;
  if (diff < day) return `${Math.floor(diff / hour)}h`;
  if (diff < week) return `${Math.floor(diff / day)}d`;
  return new Date(iso).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

export default function ChatsView() {
  const router = useRouter();
  const supabase = createClient();
  const { eu } = useUsageGate({ autoPaywall: false });
  const [threads, setThreads] = useState<ChatThread[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [untrainedCount, setUntrainedCount] = useState(0);

  const load = useCallback(async () => {
    try {
      const {
        data: { user },
        error: authErr,
      } = await supabase.auth.getUser();
      if (authErr || !user) {
        router.replace('/login');
        return;
      }

      const { data: characters } = await supabase
        .from('characters')
        .select('id, name, platform, selected_avatar, created_at, is_trained')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });

      const { data: messages } = await supabase
        .from('messages')
        .select('id, character_id, their_message, chosen_response, created_at')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });

      const chars = (characters ?? []) as CharacterRow[];
      setUntrainedCount(chars.filter((c) => !c.is_trained).length);
      const trained = chars.filter((c) => c.is_trained);
      const msgs = (messages ?? []) as MessageRow[];

      const latestByChar = new Map<string, MessageRow>();
      for (const m of msgs) {
        if (!latestByChar.has(m.character_id)) latestByChar.set(m.character_id, m);
      }

      const list: ChatThread[] = trained.map((c) => {
        const m = latestByChar.get(c.id);
        const hasTheir = Boolean(m?.their_message);
        const hasChose = Boolean(m?.chosen_response);
        const preview = m?.chosen_response
          ? `You: ${m.chosen_response}`
          : m?.their_message
            ? m.their_message
            : 'Tap to start';

        return {
          id: c.id,
          name: c.name,
          platform: c.platform,
          emoji: getCharEmojiFromStorage(c.id),
          lastPreview: preview,
          lastAt: m?.created_at ?? c.created_at,
          unread: hasTheir && !hasChose,
        };
      });

      list.sort((a, b) => new Date(b.lastAt).getTime() - new Date(a.lastAt).getTime());
      setThreads(list);
    } catch (e) {
      console.error('[/chats] load failed:', e);
    } finally {
      setLoading(false);
    }
  }, [router, supabase]);

  const deleteChat = useCallback(
    async (id: string) => {
      setDeleting(true);
      try {
        const { error: msgErr } = await supabase.from('messages').delete().eq('character_id', id);
        if (msgErr) throw msgErr;
        const { error: charErr } = await supabase.from('characters').delete().eq('id', id);
        if (charErr) throw charErr;
        setThreads((prev) => prev.filter((t) => t.id !== id));
        toast.success('Chat deleted.');
      } catch {
        toast.error('Failed to delete chat. Try again.');
      } finally {
        setDeleting(false);
        setDeleteId(null);
      }
    },
    [supabase],
  );

  useEffect(() => {
    void load();
  }, [load]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return threads;
    return threads.filter(
      (t) => t.name.toLowerCase().includes(q) || t.platform.toLowerCase().includes(q),
    );
  }, [threads, query]);

  return (
    <div className="flex h-full min-h-0 flex-col bg-background px-4 pb-4 pt-4">
      <div className="mx-auto w-full max-w-lg">
        <div className="flex items-start justify-between gap-3">
          <h1 className="font-display text-lg font-semibold tracking-tight text-foreground">Chats</h1>
          <div className="flex shrink-0 items-center gap-2">
            <PromptCounter usage={eu} />
            <Link
              href="/create"
              className="flex h-9 w-9 items-center justify-center rounded-full bg-[color:var(--theme-accent)] text-white transition hover:brightness-110"
              aria-label="New conversation"
            >
              <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
              </svg>
            </Link>
          </div>
        </div>

        <div className="mt-4 flex items-center gap-2 rounded-xl border border-[color:var(--surface-border)] bg-card px-3 py-2">
          <svg className="h-4 w-4 shrink-0 text-subtext" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search"
            className="min-w-0 flex-1 bg-transparent text-sm text-foreground outline-none placeholder:text-subtext/50"
          />
          {query ? (
            <button
              type="button"
              onClick={() => setQuery('')}
              className="text-subtext transition hover:text-foreground"
              aria-label="Clear search"
            >
              <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          ) : null}
        </div>

        <section className="mt-4">
          {loading ? (
            <div className={`${DASHBOARD_LIST} ${DASHBOARD_LIST_DIVIDE}`}>
              {[0, 1, 2, 3].map((i) => (
                <div key={i} className="flex items-center gap-3 px-4 py-3.5">
                  <div className="skeleton h-10 w-10 shrink-0 rounded-full" />
                  <div className="min-w-0 flex-1 space-y-2">
                    <div className="skeleton h-3 w-28 rounded" />
                    <div className="skeleton h-3 w-40 rounded" />
                  </div>
                </div>
              ))}
            </div>
          ) : filtered.length === 0 ? (
            <EmptyState
              hasSearchButNoMatch={query.trim().length > 0 && threads.length > 0}
              noTrainedProfiles={threads.length === 0}
              untrainedCount={untrainedCount}
            />
          ) : (
            <div className={`${DASHBOARD_LIST} ${DASHBOARD_LIST_DIVIDE}`}>
              {filtered.map((t) => (
                <div key={t.id} className="group relative">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      setDeleteId(t.id);
                    }}
                    className="absolute right-3 top-1/2 z-10 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full text-subtext opacity-100 transition hover:bg-red-500/10 hover:text-red-500 sm:opacity-0 sm:group-hover:opacity-100"
                    aria-label={`Delete chat with ${t.name}`}
                  >
                    <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </button>

                  <Link
                    href={`/chat/${t.id}`}
                    className="flex items-center gap-3 px-4 py-3.5 pr-12 transition-colors hover:bg-[color:var(--input-bg)] active:opacity-90"
                  >
                    <span className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[color:var(--input-bg)] text-lg leading-none">
                      {t.emoji}
                      {t.unread ? (
                        <span className="absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full border-2 border-card bg-[color:var(--theme-accent)]" />
                      ) : null}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex items-baseline justify-between gap-2">
                        <span
                          className={`truncate text-sm ${t.unread ? 'font-semibold text-foreground' : 'font-medium text-foreground'}`}
                        >
                          {t.name}
                        </span>
                        <span
                          className={`shrink-0 text-[10px] font-medium ${t.unread ? 'text-[color:var(--theme-accent)]' : 'text-subtext'}`}
                        >
                          {formatTimeAgo(t.lastAt)}
                        </span>
                      </span>
                      <span className="mt-0.5 block truncate text-xs text-subtext">
                        {t.platform} · {t.lastPreview}
                      </span>
                    </span>
                  </Link>
                </div>
              ))}
            </div>
          )}
        </section>

        {deleteId ? (
          <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
            <div className="animate-slide-up w-full max-w-xs rounded-2xl border border-[color:var(--surface-border)] bg-card p-6 shadow-2xl">
              <h3 className="font-display text-base font-semibold text-foreground">Delete this chat?</h3>
              <p className="mt-1.5 text-sm text-subtext">This will remove all messages. This can&apos;t be undone.</p>
              <div className="mt-5 flex gap-2">
                <button
                  type="button"
                  onClick={() => setDeleteId(null)}
                  disabled={deleting}
                  className="flex-1 rounded-xl border border-[color:var(--surface-border)] py-2.5 text-sm font-medium text-subtext transition hover:border-[color:var(--theme-accent)]/30 disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => void deleteChat(deleteId)}
                  disabled={deleting}
                  className="flex-1 rounded-xl bg-red-500 py-2.5 text-sm font-bold text-white transition hover:bg-red-600 disabled:opacity-50"
                >
                  {deleting ? 'Deleting…' : 'Delete'}
                </button>
              </div>
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}

function EmptyState({
  hasSearchButNoMatch,
  noTrainedProfiles,
  untrainedCount,
}: {
  hasSearchButNoMatch: boolean;
  noTrainedProfiles: boolean;
  untrainedCount: number;
}) {
  if (hasSearchButNoMatch) {
    return (
      <div className={`${DASHBOARD_LIST} p-8 text-center`}>
        <p className="text-sm font-medium text-foreground">No matches</p>
        <p className="mt-1 text-xs text-subtext">Try a different search term.</p>
      </div>
    );
  }
  if (noTrainedProfiles && untrainedCount > 0) {
    return (
      <div className={`${DASHBOARD_LIST} border-dashed p-8 text-center`}>
        <p className="text-sm font-medium text-foreground">No chats to show yet</p>
        <p className="mt-1 text-xs leading-relaxed text-subtext">
          Finish training under <span className="text-foreground">Needs training</span> on Home — then profiles appear here.
        </p>
        <Link
          href="/dashboard"
          className="mt-4 inline-block rounded-xl border border-[color:var(--surface-border)] bg-[color:var(--input-bg)] px-4 py-2 text-sm font-medium text-foreground transition hover:bg-card"
        >
          Go to Home
        </Link>
      </div>
    );
  }
  return (
    <div className={`${DASHBOARD_LIST} border-dashed p-8 text-center`}>
      <p className="text-sm font-medium text-foreground">No chats yet</p>
      <p className="mt-1 text-xs text-subtext">Create a profile, train it, then start chatting.</p>
      <Link
        href="/create"
        className="mt-4 inline-block rounded-xl bg-[color:var(--theme-accent)] px-4 py-2 text-sm font-bold text-white transition hover:brightness-110"
      >
        New profile
      </Link>
    </div>
  );
}
