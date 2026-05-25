'use client';

import Link from 'next/link';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { toast } from 'sonner';

import { PaywallModal } from '@/components/PaywallModal';
import { DeepReadIcon } from '@/components/deep-read/DeepReadIcons';
import { fileToBase64, normalizeImageMediaType } from '@/lib/browser-image';
import { sanitizeCharmText } from '@/lib/charm-text';
import { DEEP_READ_ACCESS } from '@/lib/deep-read-tier';
import {
  DEEP_READ_CHARM_BUBBLE_STYLE,
  DEEP_READ_USER_BUBBLE_STYLE,
} from '@/lib/deep-read-chat-bubbles';
import { DR_SURFACE, DR_SURFACE_STYLE, resolveCharmMessages } from '@/lib/deep-read-ui';
import type { CharmMessage, DeepReadAnalysis, DeepReadRecord } from '@/types/deep-read';

type PendingFile = { file: File; preview: string };

type AnalysisUpdate = {
  analysis: DeepReadAnalysis;
  record?: DeepReadRecord;
  interest_delta?: number | null;
  previous_score?: number | null;
};

type Props = {
  deepReadId: string;
  customName: string;
  platform: string;
  analysisJson: DeepReadAnalysis;
  initialMessages: CharmMessage[];
  userPlan: string;
  promptsRemaining: number;
  onPromptsUpdate?: (remaining: number) => void;
  /** Refetch /api/usage so global prompt counter stays in sync */
  onCreditsConsumed?: () => void;
  onAnalysisUpdate?: (update: AnalysisUpdate) => void;
  sessionLayout?: boolean;
};

function planCanChat(plan: string): boolean {
  const p = plan as keyof typeof DEEP_READ_ACCESS;
  return DEEP_READ_ACCESS[p]?.canChat ?? false;
}

export function CharmChat({
  deepReadId,
  customName,
  platform,
  analysisJson,
  initialMessages,
  userPlan,
  promptsRemaining,
  onPromptsUpdate,
  onCreditsConsumed,
  onAnalysisUpdate,
  sessionLayout = false,
}: Props) {
  const seed = useMemo<CharmMessage[]>(
    () => resolveCharmMessages(analysisJson, initialMessages),
    [analysisJson, initialMessages],
  );

  const [messages, setMessages] = useState<CharmMessage[]>(seed);
  const [input, setInput] = useState('');
  const [pending, setPending] = useState<PendingFile[]>([]);
  const [loading, setLoading] = useState(false);
  const [prompts, setPrompts] = useState(promptsRemaining);
  const [paywall, setPaywall] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setMessages(seed);
  }, [seed]);

  useEffect(() => {
    setPrompts(promptsRemaining);
  }, [promptsRemaining]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  const removePending = (index: number) => {
    setPending((prev) => {
      const next = [...prev];
      URL.revokeObjectURL(next[index]!.preview);
      next.splice(index, 1);
      return next;
    });
  };

  const addPendingFiles = (fileList: FileList | null) => {
    if (!fileList?.length) return;
    const picked = Array.from(fileList).slice(0, 5);
    setPending((prev) => [
      ...prev,
      ...picked.map((file) => ({ file, preview: URL.createObjectURL(file) })),
    ]);
  };

  const send = useCallback(async () => {
    const text = input.trim();
    const hasAttachments = pending.length > 0;
    if ((!text && !hasAttachments) || loading) return;
    if (!planCanChat(userPlan)) {
      setPaywall(true);
      return;
    }
    if (prompts <= 0 && !DEEP_READ_ACCESS[userPlan as keyof typeof DEEP_READ_ACCESS]?.unlimited) {
      setPaywall(true);
      return;
    }

    setLoading(true);
    setInput('');

    const displayText = text || (hasAttachments ? 'Added new screenshots' : '');
    const userMsg: CharmMessage = {
      role: 'user',
      content: displayText,
      timestamp: new Date().toISOString(),
    };
    setMessages((m) => [...m, userMsg]);

    let screenshots: Array<{ base64: string; mimeType: string }> = [];
    if (hasAttachments) {
      screenshots = await Promise.all(
        pending.map(async (p) => ({
          base64: await fileToBase64(p.file),
          mimeType: normalizeImageMediaType(p.file),
        })),
      );
    }

    try {
      const res = await fetch('/api/deep-read/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          deepReadId,
          message: text || undefined,
          analysisJson,
          chatHistory: messages.map((m) => ({ role: m.role, content: m.content })),
          customName,
          platform,
          tags: [],
          screenshots: screenshots.length ? screenshots : undefined,
        }),
      });

      if (res.status === 402) {
        setPaywall(true);
        onCreditsConsumed?.();
        return;
      }

      if (!res.ok) throw new Error('Chat failed');

      const data = (await res.json()) as {
        reply: string;
        reanalyzed?: boolean;
        analysis?: DeepReadAnalysis;
        record?: DeepReadRecord;
        interest_delta?: number | null;
        previous_score?: number | null;
        prompts_remaining?: number | null;
      };

      const charmMsg: CharmMessage = {
        role: 'charm',
        content: sanitizeCharmText(data.reply),
        timestamp: new Date().toISOString(),
      };
      setMessages((m) => [...m, charmMsg]);

      if (data.reanalyzed && data.analysis) {
        onAnalysisUpdate?.({
          analysis: data.analysis,
          record: data.record,
          interest_delta: data.interest_delta,
          previous_score: data.previous_score,
        });
      }

      pending.forEach((p) => URL.revokeObjectURL(p.preview));
      setPending([]);

      onCreditsConsumed?.();

      if (typeof data.prompts_remaining === 'number') {
        setPrompts(data.prompts_remaining);
        onPromptsUpdate?.(data.prompts_remaining);
      } else if (!DEEP_READ_ACCESS[userPlan as keyof typeof DEEP_READ_ACCESS]?.unlimited) {
        setPrompts((p) => Math.max(0, p - 1));
      }
    } catch {
      toast.error('Charm could not respond. Try again.');
      setMessages((m) => m.filter((msg) => msg !== userMsg));
    } finally {
      setLoading(false);
    }
  }, [
    analysisJson,
    customName,
    deepReadId,
    input,
    loading,
    messages,
    onAnalysisUpdate,
    onPromptsUpdate,
    onCreditsConsumed,
    pending,
    platform,
    prompts,
    userPlan,
  ]);

  if (!planCanChat(userPlan)) {
    return (
      <div className={`${DR_SURFACE} p-6 text-center`} style={DR_SURFACE_STYLE}>
        <div className="mx-auto flex w-fit justify-center">
          <DeepReadIcon name="lock" />
        </div>
        <p className="mt-3 text-sm font-semibold text-foreground">Chat with Charm requires Pro</p>
        <a
          href="/upgrade"
          className="mt-3 inline-block text-xs font-semibold text-[color:var(--theme-accent)] hover:underline"
        >
          Upgrade to unlock
        </a>
      </div>
    );
  }

  const unlimited = DEEP_READ_ACCESS[userPlan as keyof typeof DEEP_READ_ACCESS]?.unlimited;
  const atLimit = prompts <= 0 && !unlimited;
  const hasContent = Boolean(input.trim() || pending.length > 0);

  const inputControls = (
    <>
      <input
        ref={fileRef}
        type="file"
        accept="image/*"
        multiple
        className="hidden"
        onChange={(e) => addPendingFiles(e.target.files)}
      />
      <button
        type="button"
        disabled={loading}
        onClick={() => fileRef.current?.click()}
        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[color:var(--surface-border)] bg-[color:var(--input-bg)] text-[color:var(--theme-accent)] transition hover:border-[color:var(--theme-accent)]/40 disabled:opacity-50"
        aria-label="Attach screenshots"
        title="Attach screenshots"
      >
        <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M21.44 11.05l-9.19 9.19a6 6 0 01-8.49-8.49l9.19-9.19a4 4 0 015.66 5.66l-9.2 9.19a2 2 0 01-2.83-2.83l8.49-8.48"
          />
        </svg>
      </button>
      <input
        value={input}
        onChange={(e) => setInput(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            void send();
          }
        }}
        disabled={loading}
        placeholder="Ask Charm anything…"
        className="min-w-0 flex-1 rounded-full border border-[color:var(--surface-border)] bg-[color:var(--input-bg)] px-4 py-2.5 text-sm font-medium text-foreground outline-none placeholder:text-subtext focus:border-[color:var(--theme-accent)]/40"
      />
      <button
        type="button"
        onClick={() => {
          if (atLimit) {
            setPaywall(true);
            return;
          }
          void send();
        }}
        disabled={loading || !hasContent || atLimit}
        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[color:var(--theme-accent)] text-white transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-40"
        aria-label="Send"
      >
        <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M5 12h14M12 5l7 7-7 7" />
        </svg>
      </button>
    </>
  );

  const pendingBar =
    pending.length > 0 ? (
      <div className="mb-2 flex gap-2 overflow-x-auto pb-1">
        {pending.map((p, i) => (
          <div key={p.preview} className="relative shrink-0">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={p.preview}
              alt=""
              className="h-12 w-10 rounded-md border border-[color:var(--surface-border)] object-cover"
            />
            <button
              type="button"
              onClick={() => removePending(i)}
              className="absolute -right-1 -top-1 flex h-4 w-4 items-center justify-center rounded-full bg-foreground/80 text-[10px] text-background"
            >
              ×
            </button>
          </div>
        ))}
      </div>
    ) : null;

  const messageList = (
    <div className="space-y-3" data-deep-read-chat>
      {messages.map((m, i) =>
        m.role === 'charm' ? (
          <div key={`${m.timestamp}-${i}`} className="flex justify-start gap-2">
            {i === 0 ? (
              <span className="mt-1 shrink-0">
                <DeepReadIcon name="zap" size={14} />
              </span>
            ) : (
              <span className="w-8 shrink-0" aria-hidden />
            )}
            <div
              data-dr-msg="charm"
              className="dr-charm-bubble max-w-[85%] rounded-[18px] rounded-bl-[4px] px-4 py-3 text-sm font-medium leading-relaxed"
              style={DEEP_READ_CHARM_BUBBLE_STYLE}
            >
              <span className="block" style={{ color: '#171717' }}>
                {m.content}
              </span>
            </div>
          </div>
        ) : (
          <div key={`${m.timestamp}-${i}`} className="flex justify-end">
            <div
              data-dr-msg="user"
              className="dr-user-bubble max-w-[85%] rounded-[18px] rounded-br-[4px] px-4 py-3 text-sm font-medium leading-relaxed"
              style={DEEP_READ_USER_BUBBLE_STYLE}
            >
              <span className="block" style={{ color: '#FFFFFF' }}>
                {m.content}
              </span>
            </div>
          </div>
        ),
      )}
      {loading ? (
        <div className="flex justify-start gap-2">
          <span className="w-8 shrink-0" aria-hidden />
          <div
            data-dr-msg="charm"
            className="dr-charm-bubble rounded-[18px] rounded-bl-[4px] px-4 py-3 text-sm opacity-70"
            style={DEEP_READ_CHARM_BUBBLE_STYLE}
          >
            …
          </div>
        </div>
      ) : null}
      <div ref={bottomRef} />
    </div>
  );

  if (sessionLayout) {
    return (
      <>
        <PaywallModal open={paywall} onClose={() => setPaywall(false)} />
        <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-4">
            <div className="mx-auto w-full max-w-lg">{messageList}</div>
          </div>
          <div className="deep-read-composer-dock relative z-20 shrink-0 border-t border-[color:var(--surface-border)] px-3 pb-2 pt-2">
            <div className="mx-auto w-full max-w-lg [&_button]:h-9 [&_button]:w-9 [&_input]:py-2">
              {atLimit ? (
                <div className="mb-3 rounded-xl border border-red-500/25 bg-red-500/8 px-3 py-2.5">
                  <div className="flex items-center gap-2">
                    <p className="min-w-0 flex-1 text-xs font-semibold text-foreground">
                      Out of prompts for today. Upgrade to keep chatting.
                    </p>
                    <Link
                      href="/upgrade"
                      className="shrink-0 rounded-lg bg-red-500 px-3 py-1.5 text-[10px] font-bold text-white"
                    >
                      Upgrade
                    </Link>
                  </div>
                </div>
              ) : null}
              {pendingBar}
              <div className="flex items-center gap-2">{inputControls}</div>
            </div>
          </div>
        </div>
      </>
    );
  }

  return (
    <div className={`flex flex-col overflow-hidden ${DR_SURFACE}`} style={DR_SURFACE_STYLE}>
      <PaywallModal open={paywall} onClose={() => setPaywall(false)} />
      <div className="max-h-[min(420px,55vh)] overflow-y-auto px-4 py-4">{messageList}</div>
      <div className="shrink-0 border-t border-[color:var(--surface-border)] bg-card p-3">
        {pendingBar}
        <div className="flex items-center gap-2">{inputControls}</div>
      </div>
    </div>
  );
}
