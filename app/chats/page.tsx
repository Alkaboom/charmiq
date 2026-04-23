'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';

import { QuickAvatarDock, getQuickBarSlots } from '@/components/QuickAvatarDock';
import { useDevPreview } from '@/components/DevPreviewProvider';
import { createClient } from '@/lib/supabase/client';
import type { UsageCheckResult } from '@/lib/usage';
import type { AvatarId } from '@/constants/avatars';
import { isAvatarId } from '@/constants/avatars';

const CHAR_EMOJI_KEY = (id: string) => `ciq_char_emoji_v1_${id}`;
const DEFAULT_EMOJI = '🔥';

function getCharEmoji(id: string): string {
  if (typeof window === 'undefined') return DEFAULT_EMOJI;
  return localStorage.getItem(CHAR_EMOJI_KEY(id)) ?? DEFAULT_EMOJI;
}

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
  isTrained: boolean;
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

export default function ChatsPage() {
  const router = useRouter();
  const supabase = createClient();
  const { overridePlan } = useDevPreview();
  const [threads, setThreads] = useState<ChatThread[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');
  const [usage, setUsage] = useState<UsageCheckResult | null>(null);
  const [voiceBar, setVoiceBar] = useState<AvatarId>('charmer');
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    const s = getQuickBarSlots();
    if (s[0] && isAvatarId(s[0])) setVoiceBar(s[0] as AvatarId);
  }, []);

  const load = useCallback(async () => {
    try {
      const { data: { user }, error: authErr } = await supabase.auth.getUser();
      if (authErr || !user) {
        router.replace('/login');
        return;
      }

      const uRes = await fetch('/api/usage');
      if (uRes.ok) setUsage((await uRes.json()) as UsageCheckResult);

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
      const msgs = (messages ?? []) as MessageRow[];

      const latestByChar = new Map<string, MessageRow>();
      for (const m of msgs) {
        if (!latestByChar.has(m.character_id)) latestByChar.set(m.character_id, m);
      }

      const list: ChatThread[] = chars.map((c) => {
        const m = latestByChar.get(c.id);
        const hasTheir = Boolean(m?.their_message);
        const hasChose = Boolean(m?.chosen_response);
        const preview = m?.chosen_response
          ? `You: ${m.chosen_response}`
          : m?.their_message
            ? m.their_message
            : c.is_trained
              ? 'Tap to start a conversation'
              : 'Finish training to start chatting';

        return {
          id: c.id,
          name: c.name,
          platform: c.platform,
          initial: (c.name[0] ?? '?').toUpperCase(),
          emoji: getCharEmoji(c.id),
          isTrained: c.is_trained,
          lastPreview: preview.slice(0, 90) + (preview.length > 90 ? '…' : ''),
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

  const effPlan = overridePlan(usage?.plan ?? 'free');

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
    <div className="min-h-screen bg-background pb-40">
      {/* Sticky header */}
      <header className="sticky top-0 z-20 border-b border-white/5 bg-[#0a0f0a]/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-2xl items-center justify-between px-4 pt-6 pb-3">
          <h1 className="text-2xl font-bold tracking-tight text-white">Chats</h1>
          <Link
            href="/create"
            className="flex h-9 w-9 items-center justify-center rounded-full bg-accent text-black transition hover:brightness-110"
            aria-label="New conversation"
          >
            <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
            </svg>
          </Link>
        </div>
        <div className="mx-auto max-w-2xl px-4 pb-3">
          <div className="flex items-center gap-3 rounded-xl border border-white/5 bg-card px-4 py-2.5">
            <svg className="h-4 w-4 text-subtext" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search"
              className="flex-1 bg-transparent text-sm text-white outline-none placeholder:text-subtext/50"
            />
            {query ? (
              <button
                type="button"
                onClick={() => setQuery('')}
                className="text-subtext transition hover:text-white"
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
          <EmptyState hasAny={threads.length > 0} />
        ) : (
          <>
            <ul className="divide-y divide-white/[0.04]">
              {filtered.map((t) => (
                <li key={t.id} className="flex items-center gap-1">
                  <Link
                    href={t.isTrained ? `/chat/${t.id}` : `/create?id=${t.id}`}
                    className="flex flex-1 items-center gap-3 rounded-xl px-3 py-3 transition hover:bg-white/[0.03]"
                  >
                    {/* Avatar */}
                    <div className="relative shrink-0">
                      <div
                        className="flex h-14 w-14 items-center justify-center rounded-full text-2xl shadow-[0_0_0_2px_rgba(255,255,255,0.04)]"
                        style={{ background: platformGradient(t.platform) }}
                      >
                        {t.emoji}
                      </div>
                      {t.unread ? (
                        <span className="absolute bottom-0 right-0 h-3.5 w-3.5 rounded-full border-2 border-background bg-accent" />
                      ) : null}
                    </div>

                    {/* Body */}
                    <div className="min-w-0 flex-1">
                      <div className="flex items-baseline justify-between gap-2">
                        <p className={`truncate text-[15px] ${t.unread ? 'font-bold text-white' : 'font-semibold text-white'}`}>
                          {t.name}
                        </p>
                        <span className={`shrink-0 text-[11px] ${t.unread ? 'font-semibold text-violet' : 'text-subtext'}`}>
                          {formatTimeAgo(t.lastAt)}
                        </span>
                      </div>
                      <div className="mt-0.5 flex items-center gap-2">
                        <p className={`truncate text-[13px] ${t.unread ? 'text-white/85' : 'text-subtext'}`}>
                          {t.lastPreview}
                        </p>
                      </div>
                      <p className="mt-0.5 text-[11px] text-subtext/60">{t.platform}</p>
                    </div>
                  </Link>

                  {/* Delete button */}
                  <button
                    type="button"
                    onClick={(e) => { e.preventDefault(); setDeleteId(t.id); }}
                    aria-label="Delete chat"
                    className="group mr-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-subtext/40 transition hover:text-red-500"
                  >
                    <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                    </svg>
                  </button>
                </li>
              ))}
            </ul>

            {deleteId ? (
              <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
                <div className="animate-slide-up w-full max-w-xs rounded-2xl border border-white/10 bg-card p-6 shadow-2xl">
                  <h3 className="text-base font-semibold text-white">Delete this chat?</h3>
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

      {/* Quick voice loadout — fixed above bottom nav; same 4 slots as in chat */}
      <div className="fixed bottom-20 left-0 right-0 z-40 border-t border-white/5 bg-[#0a0a0f]/95 px-4 py-2.5 backdrop-blur-md">
        <div className="mx-auto max-w-2xl">
          <p className="mb-1 text-[9px] text-subtext">Your 4 quick voices (tap + to change the lineup)</p>
          <QuickAvatarDock
            value={voiceBar}
            onChange={setVoiceBar}
            plan={effPlan}
            isAdmin={usage?.isAdmin}
          />
        </div>
      </div>
    </div>
  );
}

function EmptyState({ hasAny }: { hasAny: boolean }) {
  if (hasAny) {
    return (
      <div className="mx-auto mt-16 max-w-sm rounded-2xl border border-white/5 bg-card p-8 text-center">
        <p className="text-sm font-semibold text-white">No matches</p>
        <p className="mt-1 text-xs text-subtext">Try a different search term.</p>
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
      <p className="mt-4 text-base font-semibold text-white">No chats yet</p>
      <p className="mt-1 text-xs leading-relaxed text-subtext">
        Create a profile and upload screenshots — then CharmIQ will draft replies you can pick from.
      </p>
      <Link
        href="/create"
        className="mt-6 inline-block rounded-xl bg-accent px-5 py-2.5 text-sm font-bold text-black transition hover:shadow-glow"
      >
        Create a profile
      </Link>
    </div>
  );
}
