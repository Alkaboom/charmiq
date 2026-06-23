'use client';

import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { useCallback, useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';

import { QuickAvatarDock } from '@/components/QuickAvatarDock';
import { ConversationHistory, type HistoryMessage } from '@/components/ConversationHistory';
import { useDevPreview } from '@/components/DevPreviewProvider';
import { PaywallModal } from '@/components/PaywallModal';
import { PromptCounter } from '@/components/PromptCounter';
import { ResponseCard } from '@/components/ResponseCard';
import type { AvatarId } from '@/constants/avatars';
import { isAvatarId } from '@/constants/avatars';
import { fileToBase64, normalizeImageMediaType } from '@/lib/browser-image';
import { phCapture } from '@/lib/posthog-client';
import { DEFAULT_CHAR_EMOJI, getCharEmojiFromStorage } from '@/lib/character-emoji';
import { createClient } from '@/lib/supabase/client';
import { useTheme } from '@/lib/theme-context';
import { useUsageGate } from '@/lib/use-usage-gate';
import type { UsageCheckResult } from '@/lib/usage-core';

/* ------------------------------------------------------------------ */
/* Types                                                               */
/* ------------------------------------------------------------------ */

type GenResponses = {
  option_a: string;
  option_b: string;
  option_c: string;
  strategy_a: string;
  strategy_b: string;
  strategy_c: string;
};

type Character = {
  id: string;
  name: string;
  platform: string;
  is_trained: boolean;
  // Extra columns (may be empty until migration is run)
  last_message: string;
  conversation_context: string;
  communication_style: string;
  personality_tone: string;
};

/* ------------------------------------------------------------------ */
/* Helpers                                                             */
/* ------------------------------------------------------------------ */

function cleanError(e: unknown): string {
  const raw = e instanceof Error ? e.message : String(e);
  if (raw.includes('key is invalid') || raw.includes('API key')) return 'AI service key issue — contact support.';
  if (raw.includes('busy') || raw.includes('429')) return 'AI service is busy. Please try again.';
  if (raw.includes('unavailable') || raw.includes('5')) return 'AI service is temporarily down. Please try again.';
  if (raw.includes('limit reached') || raw.includes('PAYWALL')) return 'Daily limit reached. Upgrade to continue.';
  if (raw.includes('Elite only') || raw.includes('ELITE_ONLY')) return 'Freak 2.0 is available on Elite only.';
  return 'Something went wrong. Please try again.';
}

/* ------------------------------------------------------------------ */
/* Component                                                           */
/* ------------------------------------------------------------------ */

export default function ChatView() {
  const params = useParams();
  const id = String(params.id);
  const router = useRouter();
  const supabase = createClient();
  const { theme } = useTheme();
  const { overridePlan, previewPlan, trackGeneration } = useDevPreview();
  const { eu, usageLoading, paywall, setPaywall, isFreeUser, atLimit, refreshUsage } = useUsageGate();
  const bottomRef = useRef<HTMLDivElement>(null);

  const [character, setCharacter] = useState<Character | null>(null);
  const [avatarId, setAvatarId] = useState<AvatarId>('charmer');
  const [messages, setMessages] = useState<HistoryMessage[]>([]);

  /* PATH A state */
  const [seedMessage, setSeedMessage] = useState('');
  const [autoFired, setAutoFired] = useState(false);

  /* Input state (PATH B) */
  const [theirInput, setTheirInput] = useState('');
  const [latestFile, setLatestFile] = useState<File | null>(null);

  /* Response state */
  const [responses, setResponses] = useState<GenResponses | null>(null);
  const [messageId, setMessageId] = useState<string | null>(null);
  const [replyOverrides, setReplyOverrides] = useState<
    Partial<Pick<GenResponses, 'option_a' | 'option_b' | 'option_c'>>
  >({});
  const [selectedKey, setSelectedKey] = useState<keyof GenResponses | null>(null);
  const [generating, setGenerating] = useState(false);
  const [lastSentMessage, setLastSentMessage] = useState('');

  /* Misc */
  const [charEmoji, setCharEmoji] = useState(DEFAULT_CHAR_EMOJI);

  useEffect(() => {
    setReplyOverrides({});
  }, [messageId]);

  const effectivePlan = overridePlan(eu?.plan ?? 'free');
  const isUnlimited = eu?.unlimited === true || eu?.isAdmin === true;
  const remaining = isUnlimited ? Infinity : Math.max((eu?.dailyLimit ?? 0) - (eu?.usedToday ?? 0), 0);

  /* ---------------------------------------------------------------- */
  /* Load character + messages                                        */
  /* ---------------------------------------------------------------- */
  const load = useCallback(async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) { router.replace('/login'); return; }

    const canFreak20 = eu?.plan === 'elite' || eu?.isAdmin === true;

    /* Core query — columns that always exist */
    const { data: ch, error } = await supabase
      .from('characters')
      .select('id, name, platform, is_trained, selected_avatar')
      .eq('id', id).eq('user_id', user.id).maybeSingle();
    if (error || !ch) { router.replace('/dashboard'); return; }

    /* Extra analysis columns — silently ignore if not migrated yet */
    let last_message = '';
    let conversation_context = '';
    let communication_style = '';
    let personality_tone = '';
    try {
      const { data: extra } = await supabase
        .from('characters')
        .select('last_message, conversation_context, communication_style, personality_tone')
        .eq('id', id).eq('user_id', user.id).maybeSingle();
      const e = extra as Record<string, unknown> | null;
      last_message       = String(e?.last_message ?? '').trim();
      conversation_context = String(e?.conversation_context ?? '').trim();
      communication_style  = String(e?.communication_style ?? '').trim();
      personality_tone     = String(e?.personality_tone ?? '').trim();
    } catch { /* columns not yet added */ }

    setCharacter({ ...ch, last_message, conversation_context, communication_style, personality_tone });
    const sel = String((ch as { selected_avatar?: string }).selected_avatar ?? '');
    if (isAvatarId(sel)) {
      if (sel === 'freak20' && !canFreak20) setAvatarId('freak');
      else setAvatarId(sel);
    } else {
      setAvatarId('charmer');
    }

    /* Messages — include cached response options so we can restore pending state */
    const { data: msgs } = await supabase
      .from('messages')
      .select('id, their_message, chosen_response, avatar_used, created_at, response_smooth, response_warm, response_direct')
      .eq('character_id', id).eq('user_id', user.id)
      .order('created_at', { ascending: true });

    type MsgWithOptions = HistoryMessage & {
      response_smooth: string | null;
      response_warm: string | null;
      response_direct: string | null;
    };
    const all = (msgs ?? []) as MsgWithOptions[];

    /* If the most recent row has no chosen_response but does have 3 cached
       options, it's a pending message from a previous session. Restore the
       response cards and exclude it from the scrollable history (it's shown
       as the "pending" bubble instead, to avoid duplication). */
    const latest = all[all.length - 1];
    const hasPendingOptions =
      !!latest &&
      !latest.chosen_response &&
      !!latest.response_smooth &&
      !!latest.response_warm &&
      !!latest.response_direct;

    if (hasPendingOptions && latest) {
      setResponses({
        option_a: latest.response_smooth ?? '',
        option_b: latest.response_warm ?? '',
        option_c: latest.response_direct ?? '',
        strategy_a: '',
        strategy_b: '',
        strategy_c: '',
      });
      setMessageId(latest.id);
      setLastSentMessage(latest.their_message);
      if (latest.avatar_used && isAvatarId(latest.avatar_used)) {
        const au = latest.avatar_used;
        setAvatarId(au === 'freak20' && !canFreak20 ? 'freak' : au);
      }
      setAutoFired(true); // don't re-fire PATH A
    }

    const history = (hasPendingOptions ? all.slice(0, -1) : all) as HistoryMessage[];
    setMessages(history);

    /* PATH A: set seed only on first open (no prior messages + last_message exists) */
    if (ch.is_trained && last_message && history.length === 0 && !hasPendingOptions) {
      setSeedMessage(last_message);
    }
  }, [id, router, supabase, eu]);

  useEffect(() => { void load(); }, [load]);

  useEffect(() => {
    setCharEmoji(getCharEmojiFromStorage(id));
  }, [id]);

  /* Scroll to bottom */
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, responses, generating]);

  /* ---------------------------------------------------------------- */
  /* PATH A: auto-generate on seed message                            */
  /* ---------------------------------------------------------------- */
  useEffect(() => {
    if (usageLoading || atLimit) return;
    if (!seedMessage || !character?.is_trained || autoFired || generating || responses || messages.length > 0) return;
    setAutoFired(true);

    void (async () => {
      setGenerating(true);
      setLastSentMessage(seedMessage);
      try {
        const res = await fetch('/api/generate', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ characterId: id, avatarId: 'charmer', theirMessage: seedMessage }),
        });
        const data = await res.json() as { responses?: GenResponses; messageId?: string; usage?: UsageCheckResult; error?: string };
        if (res.status === 402) { setPaywall(true); void refreshUsage(); return; }
        if (!res.ok) {
          // PATH A failure → fall back to PATH B silently
          console.warn('[chat] Path A auto-gen failed:', data.error);
          setSeedMessage('');
          setAutoFired(false);
          return;
        }
        setResponses(data.responses ?? null);
        setMessageId(data.messageId ?? null);
        phCapture('reply_generated', { path: 'auto' });
        void refreshUsage();
        if (previewPlan) trackGeneration();
      } catch (e) {
        console.warn('[chat] Path A auto-gen threw:', e);
        setSeedMessage('');
        setAutoFired(false);
      } finally {
        setGenerating(false);
      }
    })();
  }, [seedMessage, character, autoFired, generating, responses, messages.length, id, previewPlan, trackGeneration, usageLoading, atLimit, refreshUsage, setPaywall]);

  /* ---------------------------------------------------------------- */
  /* Avatar persistence                                               */
  /* ---------------------------------------------------------------- */
  const persistAvatar = useCallback(async (next: AvatarId) => {
    setAvatarId(next);
    await fetch(`/api/characters/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ selected_avatar: next }),
    });
  }, [id]);

  /* ---------------------------------------------------------------- */
  /* Generate (PATH B — manual)                                       */
  /* ---------------------------------------------------------------- */
  async function generate() {
    if (!character?.is_trained) { toast.error('This character is not trained yet.'); return; }
    if (atLimit) { setPaywall(true); return; }
    const text = theirInput.trim();
    if (!text && !latestFile) { toast.error('Paste her message or upload a screenshot.'); return; }

    setGenerating(true);
    setSelectedKey(null);
    setLastSentMessage(text);
    try {
      let imageBase64: string | undefined;
      let imageMedia: string | undefined;
      if (latestFile) {
        imageBase64 = await fileToBase64(latestFile);
        imageMedia = normalizeImageMediaType(latestFile);
      }
      const res = await fetch('/api/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          characterId: id, avatarId, theirMessage: text,
          theirMessageImageBase64: imageBase64, theirMessageImageMediaType: imageMedia,
        }),
      });
      const data = await res.json() as { responses?: GenResponses; messageId?: string; usage?: UsageCheckResult; error?: string };
      if (res.status === 402) { setPaywall(true); void refreshUsage(); return; }
      if (!res.ok) throw new Error(data.error ?? 'Generation failed');
      setResponses(data.responses ?? null);
      setMessageId(data.messageId ?? null);
      phCapture('reply_generated', { path: 'manual', had_screenshot: Boolean(latestFile) });
      void refreshUsage();
      if (previewPlan) trackGeneration();
      await load();
    } catch (e) {
      toast.error(cleanError(e));
    } finally {
      setGenerating(false);
    }
  }

  async function regenerate() {
    if (!character?.is_trained || !lastSentMessage) return;
    if (atLimit) { setPaywall(true); return; }
    setGenerating(true);
    setSelectedKey(null);
    setResponses(null);
    try {
      const res = await fetch('/api/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ characterId: id, avatarId, theirMessage: lastSentMessage }),
      });
      const data = await res.json() as { responses?: GenResponses; messageId?: string; usage?: UsageCheckResult; error?: string };
      if (res.status === 402) { setPaywall(true); void refreshUsage(); return; }
      if (!res.ok) throw new Error(data.error ?? 'Regeneration failed');
      setResponses(data.responses ?? null);
      setMessageId(data.messageId ?? null);
      phCapture('reply_generated', { path: 'regenerate' });
      void refreshUsage();
      if (previewPlan) trackGeneration();
    } catch (e) {
      toast.error(cleanError(e));
    } finally {
      setGenerating(false);
    }
  }

  /* Generate AI replies for a specific message bubble (tapped sparkle button) */
  async function replyTo(messageText: string) {
    if (!character?.is_trained) { toast.error('This character is not trained yet.'); return; }
    if (atLimit) { setPaywall(true); return; }
    const text = messageText.trim();
    if (!text) return;

    setGenerating(true);
    setSelectedKey(null);
    setResponses(null);
    setLastSentMessage(text);
    setSeedMessage(text);
    setTheirInput('');
    setLatestFile(null);
    try {
      const res = await fetch('/api/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ characterId: id, avatarId, theirMessage: text }),
      });
      const data = await res.json() as { responses?: GenResponses; messageId?: string; usage?: UsageCheckResult; error?: string };
      if (res.status === 402) { setPaywall(true); void refreshUsage(); return; }
      if (!res.ok) throw new Error(data.error ?? 'Generation failed');
      setResponses(data.responses ?? null);
      setMessageId(data.messageId ?? null);
      phCapture('reply_generated', { path: 'reply_to' });
      void refreshUsage();
      if (previewPlan) trackGeneration();
    } catch (e) {
      toast.error(cleanError(e));
    } finally {
      setGenerating(false);
    }
  }

  async function selectOption(key: 'option_a' | 'option_b' | 'option_c') {
    if (!messageId || !responses) return;
    const text = (replyOverrides[key] ?? responses[key]).trim();
    const res = await fetch(`/api/messages/${messageId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ chosen_response: text }),
    });
    if (!res.ok) { toast.error('Could not save your selection. Please try again.'); return; }
    setSelectedKey(key);
    try { await navigator.clipboard.writeText(text); toast.success('Copied to clipboard'); }
    catch { toast.success('Response selected'); }
    // Clear for next round
    setSeedMessage('');
    setLastSentMessage('');
    setTheirInput('');
    setLatestFile(null);
    setResponses(null);
    setMessageId(null);
    await load();
  }

  /* ---------------------------------------------------------------- */
  /* Render guards                                                    */
  /* ---------------------------------------------------------------- */
  if (!character || usageLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background text-subtext">
        Loading…
      </div>
    );
  }

  if (!character.is_trained) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-background px-4 text-center">
        <p className="text-foreground">This character isn&apos;t trained yet.</p>
        <Link href="/create" className="text-accent hover:underline">Finish training</Link>
      </div>
    );
  }

  /* Current message being responded to (shown as pending LEFT bubble) */
  const pendingMessage = (generating || responses) ? (lastSentMessage || seedMessage) : '';
  const isPathA = !!seedMessage && messages.length === 0;
  const showEmptyState = messages.length === 0 && !pendingMessage && !generating;

  /* ---------------------------------------------------------------- */
  /* Render                                                           */
  /* ---------------------------------------------------------------- */
  const isLightSurface = theme.appBackground === '#FFFFFF';
  const headerBorder = isLightSurface ? 'border-neutral-200' : 'border-white/5';

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <PaywallModal
        open={paywall}
        onClose={() => setPaywall(false)}
        isFreeUser={isFreeUser}
        requireSubscription={isFreeUser}
      />

      {/* Header */}
      <header
        className={`sticky top-0 z-30 border-b ${headerBorder} px-4 py-3 ${isLightSurface ? '' : 'backdrop-blur-sm'}`}
        style={{ backgroundColor: theme.navBackground }}
      >
        <div className="mx-auto flex max-w-3xl items-center gap-3">
          <Link
            href="/dashboard"
            className={`flex h-8 w-8 items-center justify-center rounded-full text-subtext ${isLightSurface ? 'hover:text-foreground' : 'hover:text-white'}`}
          >
            <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
            </svg>
          </Link>
          <div
            className="flex h-8 w-8 items-center justify-center rounded-full text-xl leading-none"
            style={{ backgroundColor: `${theme.accent}22` }}
            title={character.name}
          >
            {charEmoji}
          </div>
          <div className="flex-1">
            <p className="text-sm font-semibold text-foreground">{character.name}</p>
            <p className="text-[10px] text-subtext">{character.platform}</p>
          </div>
          <PromptCounter usage={eu} />
        </div>
      </header>

      {/* Chat area */}
      <div className="mx-auto w-full max-w-3xl flex-1 px-4 py-4">

        {/* Empty state (PATH B, no history) */}
        {showEmptyState ? (
          <div className="flex flex-col items-center py-16 text-center">
            <p className="text-sm text-subtext">No messages yet.</p>
            <p className="mt-1 text-xs text-subtext/50">Paste her message below to get started.</p>
          </div>
        ) : (
          /* Conversation history (completed pairs) */
          <ConversationHistory
            messages={messages}
            onReply={(text) => void replyTo(text)}
            replyDisabled={generating}
          />
        )}

        {/* PATH A loading state: spinning while auto-gen fires */}
        {isPathA && generating && !pendingMessage ? (
          <div className="mt-8 flex flex-col items-center gap-3 py-6">
            <div className="h-6 w-6 animate-spin rounded-full border-2 border-accent border-t-transparent" />
            <p className="text-xs text-subtext">Generating responses for {character.name}&apos;s last message…</p>
          </div>
        ) : null}

        {/* Pending message bubble — her current message (LEFT) */}
        {pendingMessage ? (
          <div className="mt-4 flex items-end justify-start gap-2">
            <div className="max-w-[75%]">
              <div
                className="px-4 py-2.5"
                style={{
                  backgroundColor: theme.receivedBubble,
                  color: theme.receivedText,
                  borderRadius: '18px 18px 18px 4px',
                }}
              >
                <p className="text-sm">{pendingMessage}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => void replyTo(pendingMessage)}
              disabled={generating}
              aria-label="Generate new replies for this message"
              title="Generate new replies for this message"
              className="mb-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border transition hover:brightness-110 disabled:pointer-events-none disabled:opacity-30"
              style={{
                borderColor: `${theme.accent}55`,
                backgroundColor: `${theme.accent}18`,
                color: theme.accent,
                boxShadow: `0 0 12px ${theme.accent}28`,
              }}
            >
              <svg className="h-4 w-4" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                <path d="M11.27 3.77a.75.75 0 011.46 0l.74 2.59a4.5 4.5 0 003.17 3.17l2.59.74a.75.75 0 010 1.46l-2.59.74a4.5 4.5 0 00-3.17 3.17l-.74 2.59a.75.75 0 01-1.46 0l-.74-2.59a4.5 4.5 0 00-3.17-3.17l-2.59-.74a.75.75 0 010-1.46l2.59-.74a4.5 4.5 0 003.17-3.17l.74-2.59z" />
                <path d="M18.75 2.25a.5.5 0 01.96 0l.3 1.04a2 2 0 001.4 1.4l1.04.3a.5.5 0 010 .96l-1.04.3a2 2 0 00-1.4 1.4l-.3 1.04a.5.5 0 01-.96 0l-.3-1.04a2 2 0 00-1.4-1.4l-1.04-.3a.5.5 0 010-.96l1.04-.3a2 2 0 001.4-1.4l.3-1.04z" />
              </svg>
            </button>
          </div>
        ) : null}

        {/* Response cards */}
        {generating && pendingMessage ? (
          <div className="mt-4 space-y-3">
            <p className="text-xs font-medium text-subtext">Generating responses…</p>
            <div className="grid grid-cols-2 gap-3">
              {[1, 2].map((k) => <div key={k} className="skeleton h-32 rounded-2xl" />)}
            </div>
            <div className="skeleton h-32 rounded-2xl" />
          </div>
        ) : responses ? (
          <div className="mt-4 space-y-3">
            <div className="flex items-center justify-between">
              <p className="text-xs font-medium text-subtext">Choose a response</p>
              <button
                type="button"
                onClick={() => void regenerate()}
                disabled={generating || atLimit}
                className={`flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11px] font-medium text-subtext transition hover:border-[color:var(--theme-accent)] hover:text-[color:var(--theme-accent)] disabled:opacity-50 ${isLightSurface ? 'border-neutral-200' : 'border-white/10'}`}
              >
                <svg className="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M4 4v5h4.586M20 20v-5h-4.586M4.929 9A8 8 0 0119.07 9M19.071 15A8 8 0 014.93 15" />
                </svg>
                Refresh
              </button>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <ResponseCard
                label="Option A"
                text={replyOverrides.option_a ?? responses.option_a}
                strategy={responses.strategy_a}
                selected={selectedKey === 'option_a'}
                onSelect={() => void selectOption('option_a')}
                secretAdminEdit={eu?.isAdmin === true}
                onAdminBodyChange={(next) =>
                  setReplyOverrides((o) => ({ ...o, option_a: next }))
                }
              />
              <ResponseCard
                label="Option B"
                text={replyOverrides.option_b ?? responses.option_b}
                strategy={responses.strategy_b}
                selected={selectedKey === 'option_b'}
                onSelect={() => void selectOption('option_b')}
                secretAdminEdit={eu?.isAdmin === true}
                onAdminBodyChange={(next) =>
                  setReplyOverrides((o) => ({ ...o, option_b: next }))
                }
              />
            </div>
            <ResponseCard
              label="Option C"
              text={replyOverrides.option_c ?? responses.option_c}
              strategy={responses.strategy_c}
              selected={selectedKey === 'option_c'}
              onSelect={() => void selectOption('option_c')}
              secretAdminEdit={eu?.isAdmin === true}
              onAdminBodyChange={(next) =>
                setReplyOverrides((o) => ({ ...o, option_c: next }))
              }
            />
          </div>
        ) : null}

        <div ref={bottomRef} />
      </div>

      {/* Bottom bar */}
      <div
        className={`sticky bottom-0 z-20 border-t ${isLightSurface ? '' : 'backdrop-blur-sm'} ${headerBorder}`}
        style={{ backgroundColor: theme.navBackground }}
      >
        {atLimit ? (
          <div className="animate-slide-up border-b border-red-500/20 bg-red-500/5 px-4 py-3">
            <div className="mx-auto flex max-w-3xl items-center gap-3">
              <div className="flex-1">
                <p className="text-sm font-semibold text-foreground">You&apos;ve run out of responses today</p>
                <p className="mt-0.5 text-xs text-subtext">Upgrade to keep the conversation going.</p>
              </div>
              <Link href="/upgrade" className="shrink-0 rounded-xl bg-red-500 px-5 py-2.5 text-xs font-bold text-white shadow-lg shadow-red-500/20 transition hover:bg-red-400">
                Upgrade Now
              </Link>
            </div>
          </div>
        ) : null}

        <div className="px-4 pb-3 pt-2">
          <div className="mx-auto mb-1.5 max-w-3xl">
            <QuickAvatarDock
              value={avatarId}
              disabled={generating || atLimit}
              plan={effectivePlan}
              isAdmin={eu?.isAdmin}
              onChange={(v) => void persistAvatar(v)}
            />
          </div>
          <div className="mx-auto flex max-w-3xl items-end gap-2">
            <label
              className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border ${atLimit ? 'pointer-events-none opacity-30' : `cursor-pointer text-subtext ${isLightSurface ? 'hover:text-foreground border-neutral-300' : 'hover:text-white border-white/10'}`}`}
            >
              <input
                type="file"
                accept="image/*"
                className="hidden"
                disabled={atLimit || generating}
                onChange={(e) => {
                  const file = e.target.files?.[0] ?? null;
                  setLatestFile(file);
                  if (file) phCapture('screenshot_uploaded', { surface: 'chat' });
                }}
              />
              <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M15.172 7l-6.586 6.586a2 2 0 102.828 2.828l6.414-6.586a4 4 0 00-5.656-5.656l-6.415 6.585a6 6 0 108.486 8.486L20.5 13" />
              </svg>
            </label>
            <div className="flex-1">
              <textarea
                value={theirInput}
                onChange={(e) => setTheirInput(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); void generate(); } }}
                disabled={generating || atLimit}
                rows={1}
                placeholder={
                  atLimit ? 'Daily limit reached'
                  : generating ? 'Generating…'
                  : avatarId === 'charmer' ? 'Get a charming reply'
                  : avatarId === 'romantic' ? 'Get a romantic reply'
                  : avatarId === 'smooth' ? 'Get a smooth reply'
                  : avatarId === 'freak' ? 'Get an NSFW reply'
                  : avatarId === 'freak20' ? 'Freak 2.0 — immersive reply'
                  : 'Paste her message, then tap ✨'
                }
                className={`w-full resize-none rounded-xl border px-4 py-2.5 text-sm outline-none transition ${
                  atLimit
                    ? isLightSurface
                      ? 'border-neutral-400/25 bg-neutral-400/[0.08] text-subtext/40 placeholder:text-subtext/30'
                      : 'border-white/5 bg-white/[0.02] text-subtext/40 placeholder:text-subtext/30'
                    : isLightSurface
                      ? 'border-neutral-300 text-foreground placeholder:text-neutral-400 focus:border-[color:var(--theme-accent)]'
                      : 'border-white/10 text-foreground focus:border-accent'
                }`}
                style={
                  atLimit
                    ? undefined
                    : { backgroundColor: theme.inputBackground, color: theme.textColor }
                }
              />
              {latestFile ? <p className="mt-1 text-[10px] text-subtext">{latestFile.name}</p> : null}
            </div>
            <button
              type="button"
              disabled={generating || atLimit}
              onClick={() => atLimit ? setPaywall(true) : void generate()}
              aria-label={atLimit ? 'Daily limit reached — upgrade to continue' : 'Generate AI replies'}
              title={atLimit ? 'Daily limit reached' : 'Generate AI replies'}
              className={`relative flex h-11 w-11 shrink-0 items-center justify-center rounded-xl transition ${
                atLimit ? 'bg-white/5 text-subtext/40' : generating ? 'opacity-90' : 'hover:brightness-110'
              }`}
              style={
                !atLimit
                  ? {
                      backgroundColor: theme.accent,
                      color: '#FFFFFF',
                      boxShadow: generating ? undefined : `0 0 20px ${theme.accent}66`,
                    }
                  : undefined
              }
            >
              {generating ? (
                <div className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
              ) : atLimit ? (
                <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                </svg>
              ) : (
                <svg className="relative h-5 w-5" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                  {/* Big sparkle */}
                  <path d="M11.27 3.77a.75.75 0 011.46 0l.74 2.59a4.5 4.5 0 003.17 3.17l2.59.74a.75.75 0 010 1.46l-2.59.74a4.5 4.5 0 00-3.17 3.17l-.74 2.59a.75.75 0 01-1.46 0l-.74-2.59a4.5 4.5 0 00-3.17-3.17l-2.59-.74a.75.75 0 010-1.46l2.59-.74a4.5 4.5 0 003.17-3.17l.74-2.59z" />
                  {/* Small sparkle top-right */}
                  <path d="M18.75 2.25a.5.5 0 01.96 0l.3 1.04a2 2 0 001.4 1.4l1.04.3a.5.5 0 010 .96l-1.04.3a2 2 0 00-1.4 1.4l-.3 1.04a.5.5 0 01-.96 0l-.3-1.04a2 2 0 00-1.4-1.4l-1.04-.3a.5.5 0 010-.96l1.04-.3a2 2 0 001.4-1.4l.3-1.04z" />
                </svg>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
