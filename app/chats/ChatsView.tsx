'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';

import { createClient } from '@/lib/supabase/client';
import { getCharEmojiFromStorage } from '@/lib/character-emoji';
import { useTheme } from '@/lib/theme-context';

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
  initial: string;
  emoji: string;
  lastPreview: string;
  lastAt: string;
  fromThem: boolean;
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

function platformGradient(platform: string): string {
  const p = platform.toLowerCase();
  if (p.includes('insta')) return 'linear-gradient(135deg, #f09433 0%, #e6683c 25%, #dc2743 50%, #cc2366 75%, #bc1888 100%)';
  if (p.includes('whatsapp') || p.includes('wa')) return 'linear-gradient(135deg, #25D366, #128C7E)';
  if (p.includes('tinder')) return 'linear-gradient(135deg, #FF6B6B, #FE3C72)';
  if (p.includes('bumble')) return 'linear-gradient(135deg, #FFC629, #FFA500)';
  if (p.includes('hinge')) return 'linear-gradient(135deg, #AD2B37, #6B0504)';
  if (p.includes('snap')) return 'linear-gradient(135deg, #FFFC00, #FFD60A)';
  if (p.includes('tele')) return 'linear-gradient(135deg, #2AABEE, #229ED9)';
  if (p.includes('disc')) return 'linear-gradient(135deg, #7289DA, #5865F2)';
  return 'linear-gradient(135deg, #00FF7F 0%, #00b359 100%)';
}

export default function ChatsView() {
  const router = useRouter();
  const supabase = createClient();
  const { theme } = useTheme();
  const isLight = theme.appBackground === '#FFFFFF';
  const headerBorder = isLight ? 'border-black/10' : 'border-white/5';
  const [threads, setThreads] = useState<ChatThread[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [untrainedCount, setUntrainedCount] = useState(0);

  const load = useCallback(async () => {
    try {
      const { data: { user }, error: authErr } = await supabase.auth.getUser();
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
            : 'Tap to start a conversation';

        return {
          id: c.id,
          name: c.name,
          platform: c.platform,
          initial: (c.name[0] ?? '?').toUpperCase(),
          emoji: getCharEmojiFromStorage(c.id),
          lastPreview: preview,
          lastAt: m?.created_at ?? c.created_at,
          fromThem: hasTheir && !hasChose,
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

  const deleteChat = useCallback(async (id: string) => {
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
  }, [supabase]);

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
    <div className="min-h-screen bg-background pb-24">
      {/* Sticky header */}
      <header
        className={`sticky top-0 z-20 border-b backdrop-blur-md ${headerBorder}`}
        style={{ backgroundColor: theme.navBackground }}
      >
        <div className="mx-auto flex max-w-2xl items-center justify-between px-4 pt-6 pb-3">
          <h1 className="text-lg font-bold tracking-tight text-foreground">Chats</h1>
          <Link
            href="/create"
            className="flex h-9 w-9 items-center justify-center rounded-full text-white transition hover:brightness-110"
            style={{ backgroundColor: theme.accent }}
            aria-label="New conversation"
          >
            <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
            </svg>
          </Link>
        </div>
        <div className="mx-auto max-w-2xl px-4 pb-3">
          <div className={`flex items-center gap-3 rounded-xl border bg-card px-4 py-2.5 ${isLight ? 'border-black/10' : 'border-white/5'}`}>
            <svg className="h-4 w-4 text-subtext" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search"
              className="flex-1 bg-transparent text-sm text-foreground outline-none placeholder:text-subtext/50"
            />
            {query ? (
              <button
                type="button"
                onClick={() => setQuery('')}
                className={`text-subtext transition ${isLight ? 'hover:text-foreground' : 'hover:text-white'}`}
                aria-label="Clear"
              >
                <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            ) : null}
          </div>
        </div>
      </header>

      {/* Thread list */}
      <div className="mx-auto max-w-2xl px-2 pt-2">
        {loading ? (
          <ul className="space-y-1">
            {[0, 1, 2, 3, 4].map((i) => (
              <li key={i} className="flex items-center gap-3 rounded-xl px-3 py-3">
                <div className="skeleton h-14 w-14 shrink-0 rounded-full" />
                <div className="min-w-0 flex-1 space-y-2">
                  <div className="skeleton h-3 w-32 rounded" />
                  <div className="skeleton h-3 w-48 rounded" />
                </div>
              </li>
            ))}
          </ul>
        ) : filtered.length === 0 ? (
          <EmptyState
            hasSearchButNoMatch={query.trim().length > 0 && threads.length > 0}
            noTrainedProfiles={threads.length === 0}
            untrainedCount={untrainedCount}
          />
        ) : (
          <>
            <ul className={`divide-y ${isLight ? 'divide-black/[0.06]' : 'divide-white/[0.04]'}`}>
              {filtered.map((t) => (
                <li key={t.id} className="flex min-w-0 items-stretch gap-2 pl-1 pr-2">
                  <Link
                    href={`/chat/${t.id}`}
                    className={`flex min-w-0 flex-1 items-center gap-3 rounded-xl py-3 pl-2 pr-1 transition ${isLight ? 'hover:bg-black/[0.03]' : 'hover:bg-white/[0.03]'}`}
                  >
                    <div className="relative shrink-0">
                      <div
                        className="flex h-12 w-12 items-center justify-center rounded-full text-xl leading-none shadow-[0_0_0_2px_rgba(255,255,255,0.04)]"
                        style={{ background: platformGradient(t.platform) }}
                      >
                        {t.emoji}
                      </div>
                      {t.unread ? (
                        <span
                          className="absolute bottom-0 right-0 h-3 w-3 rounded-full border-2 border-background"
                          style={{ backgroundColor: theme.accent }}
                        />
                      ) : null}
                    </div>

                    <div className="min-w-0 flex-1 overflow-hidden">
                      <p
                        className={`truncate text-sm ${t.unread ? 'font-semibold text-foreground' : 'font-medium text-foreground'}`}
                      >
                        {t.name}
                      </p>
                      <p
                        className={`mt-0.5 truncate text-xs leading-tight ${t.unread ? 'text-foreground/80' : 'text-subtext'}`}
                      >
                        {t.lastPreview}
                      </p>
                      <p className="mt-0.5 truncate text-[10px] text-subtext/65">{t.platform}</p>
                    </div>
                  </Link>

                  <div className="flex w-9 shrink-0 flex-col items-center justify-center gap-1 py-2">
                    <span
                      className={`shrink-0 text-center text-[10px] leading-tight ${t.unread ? 'font-medium' : 'text-subtext'}`}
                      style={t.unread ? { color: theme.accent } : undefined}
                    >
                      {formatTimeAgo(t.lastAt)}
                    </span>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        setDeleteId(t.id);
                      }}
                      aria-label="Remove chat"
                      className="flex h-7 w-7 items-center justify-center rounded-full text-subtext/45 transition hover:bg-white/5 hover:text-red-400"
                    >
                      <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                      </svg>
                    </button>
                  </div>
                </li>
              ))}
            </ul>

            {deleteId ? (
              <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
                <div className="animate-slide-up w-full max-w-xs rounded-2xl border border-white/10 bg-card p-6 shadow-2xl">
                  <h3 className="text-base font-semibold text-foreground">Delete this chat?</h3>
                  <p className="mt-1.5 text-sm text-subtext">This will remove all messages. This can&apos;t be undone.</p>
                  <div className="mt-5 flex gap-2">
                    <button
                      type="button"
                      onClick={() => setDeleteId(null)}
                      disabled={deleting}
                      className="flex-1 rounded-xl border border-white/10 py-2.5 text-sm font-medium text-subtext transition hover:border-white/20 disabled:opacity-50"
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
          </>
        )}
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
      <div className="mx-auto mt-16 max-w-sm rounded-2xl border border-white/5 bg-card p-8 text-center">
        <p className="text-sm font-semibold text-foreground">No matches</p>
        <p className="mt-1 text-xs text-subtext">Try a different search term.</p>
      </div>
    );
  }
  if (noTrainedProfiles && untrainedCount > 0) {
    return (
      <div className="mx-auto mt-16 max-w-sm rounded-2xl border border-dashed border-amber-400/20 bg-card p-8 text-center">
        <p className="text-sm font-semibold text-foreground">No chats to show yet</p>
        <p className="mt-1 text-xs leading-relaxed text-subtext">
          Finish training under <span className="text-foreground/80">Needs training</span> on the Home page — then your profiles appear here.
        </p>
        <Link
          href="/dashboard"
          className="mt-5 inline-block rounded-xl border border-violet/30 bg-violet/10 px-5 py-2.5 text-sm font-semibold text-violet transition hover:bg-violet/15"
        >
          Go to Home
        </Link>
      </div>
    );
  }
  return (
    <div className="mx-auto mt-16 max-w-sm rounded-2xl border border-dashed border-white/10 bg-card p-8 text-center">
      <div
        className="mx-auto flex h-14 w-14 items-center justify-center rounded-full"
        style={{ background: 'rgba(124,58,237,0.08)' }}
      >
        <svg className="h-6 w-6 text-violet" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
        </svg>
      </div>
      <p className="mt-4 text-base font-semibold text-foreground">No chats yet</p>
      <p className="mt-1 text-xs leading-relaxed text-subtext">
        Create a profile, complete training, then open chats from here.
      </p>
      <Link
        href="/create"
        className="mt-6 inline-block rounded-xl px-5 py-2.5 text-sm font-bold text-white transition hover:brightness-110"
        style={{ backgroundColor: 'var(--theme-accent)' }}
      >
        Create a profile
      </Link>
    </div>
  );
}
