'use client';

import { useState } from 'react';
import { toast } from 'sonner';

import { OutOfPromptsBanner } from '@/components/OutOfPromptsBanner';
import { PromptCounter } from '@/components/PromptCounter';
import { useUsageGate } from '@/lib/use-usage-gate';

const AVATARS = [
  { id: 'charmer', label: 'Charmer', desc: 'Witty & magnetic' },
  { id: 'romantic', label: 'Romantic', desc: 'Deep & warm' },
  { id: 'smooth', label: 'Smooth', desc: 'Composed & cool' },
  { id: 'freak', label: 'Freak', desc: 'Bold & spicy' },
] as const;

const TENSION_LEVELS = [
  { value: 1, label: 'Light', desc: 'Casual, effortless' },
  { value: 2, label: 'Medium', desc: 'Confident, engaging' },
  { value: 3, label: 'High', desc: 'Intense, layered' },
] as const;

type AvatarId = (typeof AVATARS)[number]['id'];
type TensionLevel = 1 | 2 | 3;

export default function ParaphrasePage() {
  const { eu, usageLoading, atLimit, refreshUsage } = useUsageGate({ autoPaywall: false });
  const [text, setText] = useState('');
  const [avatarId, setAvatarId] = useState<AvatarId>('charmer');
  const [intensity, setIntensity] = useState<TensionLevel>(2);
  const [results, setResults] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState<number | null>(null);
  const [variationSeed, setVariationSeed] = useState(0);

  async function generate(seed = 0) {
    if (!text.trim()) { toast.error('Paste a message first.'); return; }
    if (atLimit) return;
    setLoading(true);
    setResults([]);
    setCopied(null);
    try {
      const res = await fetch('/api/paraphrase', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text, avatarId, intensity, variationSeed: seed }),
      });
      
      // Check for paywall FIRST — 402 means out of credits
      if (res.status === 402) {
        void refreshUsage();
        return;
      }
      
      const data = (await res.json()) as { results?: string[]; error?: string; code?: string };
      
      if (data.code === 'PAYWALL') {
        void refreshUsage();
        return;
      }
      
      if (!res.ok) throw new Error(data.error ?? 'Something went wrong');
      setResults(data.results ?? []);
      void refreshUsage();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to paraphrase');
    } finally {
      setLoading(false);
    }
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setVariationSeed(0);
    void generate(0);
  }

  function tryAgain() {
    const next = variationSeed + 1;
    setVariationSeed(next);
    void generate(next);
  }

  async function copy(idx: number) {
    if (!results[idx]) return;
    await navigator.clipboard.writeText(results[idx]);
    setCopied(idx);
    setTimeout(() => setCopied(null), 2000);
  }

  return (
    <div className="min-h-screen bg-background px-4 pb-28 pt-6">
      {usageLoading ? (
        <div className="flex min-h-[50vh] items-center justify-center text-subtext">Loading…</div>
      ) : (
      <div className="mx-auto max-w-xl">

        {/* Header */}
        <div className="mb-6 flex items-start justify-between gap-3">
          <div className="flex min-w-0 items-center gap-2.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-violet/10">
              <svg className="h-4 w-4 text-violet" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M16.862 4.487l1.687-1.688a1.875 1.875 0 112.652 2.652L10.582 16.07a4.5 4.5 0 01-1.897 1.13L6 18l.8-2.685a4.5 4.5 0 011.13-1.897l8.932-8.931zm0 0L19.5 7.125M18 14v4.75A2.25 2.25 0 0115.75 21H5.25A2.25 2.25 0 013 18.75V8.25A2.25 2.25 0 015.25 6H10" />
              </svg>
            </div>
            <div>
              <h1 className="font-display text-lg font-semibold tracking-tight text-foreground">Charm Paraphrase</h1>
              <p className="text-xs text-subtext">Get 3 better versions instantly</p>
            </div>
          </div>
          <PromptCounter usage={eu} />
        </div>

        {/* Out-of-credits banner */}
        {atLimit ? <OutOfPromptsBanner /> : null}

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Text input */}
          <div>
            <label className="mb-1.5 block text-[10px] font-medium uppercase tracking-wider text-subtext">
              Your message
            </label>
            <textarea
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Paste your message…"
              rows={4}
              className="w-full resize-none rounded-xl border border-white/[0.06] bg-card px-3 py-2.5 text-sm text-foreground placeholder:text-subtext/50 outline-none focus:border-violet/40 transition shadow-card"
            />
          </div>

          {/* Avatar picker */}
          <div>
            <label className="mb-2 block text-[10px] font-medium uppercase tracking-wider text-subtext">
              Style
            </label>
            <div className="grid grid-cols-2 gap-2">
              {AVATARS.map((a) => (
                <button
                  key={a.id}
                  type="button"
                  onClick={() => setAvatarId(a.id)}
                  className={`rounded-xl border p-2.5 text-left transition ${
                    avatarId === a.id
                      ? 'border-accent bg-accent text-white shadow-glow-sm'
                      : 'border-white/[0.08] bg-card hover:border-accent/30'
                  }`}
                >
                  <p className={`text-xs font-semibold ${avatarId === a.id ? 'text-white' : 'text-foreground'}`}>
                    {a.label}
                  </p>
                  <p className={`mt-0.5 text-[11px] leading-snug ${avatarId === a.id ? 'text-white/80' : 'text-subtext'}`}>{a.desc}</p>
                </button>
              ))}
            </div>
          </div>

          {/* Tension Level slider */}
          <div>
            <div className="mb-2 flex items-start justify-between gap-2">
              <label className="text-[10px] font-medium uppercase tracking-wider text-subtext">
                Tension level
              </label>
              <span className="max-w-[58%] text-right text-[10px] text-violet">
                <span className="font-medium">{TENSION_LEVELS[intensity - 1].label}</span>
                <span className="block font-normal text-subtext/90 sm:inline sm:ml-1">
                  {TENSION_LEVELS[intensity - 1].desc}
                </span>
              </span>
            </div>
            <div className="relative px-1">
              <input
                type="range"
                min={1}
                max={3}
                step={1}
                value={intensity}
                onChange={(e) => setIntensity(Number(e.target.value) as TensionLevel)}
                className="tension-slider w-full cursor-pointer appearance-none"
                style={{ '--val': intensity } as React.CSSProperties}
              />
              <div className="mt-2 flex justify-between px-0.5">
                {TENSION_LEVELS.map((t) => (
                  <span key={t.value} className={`text-[10px] ${intensity === t.value ? 'text-violet font-semibold' : 'text-subtext'}`}>
                    {t.label}
                  </span>
                ))}
              </div>
            </div>
          </div>

          {/* Submit */}
          <button
            type="submit"
            disabled={loading || !text.trim() || atLimit}
            className="w-full rounded-xl bg-accent py-3.5 text-sm font-bold text-white transition disabled:opacity-50 hover:shadow-glow"
          >
            {atLimit ? 'Out of prompts — Upgrade' : loading ? 'Rewriting…' : 'Rewrite Message ✨'}
          </button>
        </form>

        {/* Results */}
        {results.length > 0 && (
          <div className="mt-5 space-y-2.5">
            <h2 className="text-[10px] font-medium uppercase tracking-wider text-subtext">Your options</h2>
            {results.map((result, i) => (
              <div
                key={i}
                className="flex items-start gap-3 rounded-2xl border border-white/[0.06] bg-card p-4 shadow-card"
              >
                <span className="mt-0.5 shrink-0 text-xs font-bold text-violet">{i + 1}</span>
                <p className="flex-1 text-sm leading-relaxed text-foreground">{result}</p>
                <button
                  type="button"
                  onClick={() => void copy(i)}
                  className="shrink-0 rounded-lg border border-white/10 bg-white/5 px-3 py-1.5 text-xs font-semibold text-foreground transition hover:border-violet/40 hover:text-violet"
                >
                  {copied === i ? 'Copied!' : 'Copy'}
                </button>
              </div>
            ))}

            <button
              type="button"
              onClick={tryAgain}
              disabled={loading || atLimit}
              className="mt-1 w-full rounded-xl border border-white/[0.08] bg-card py-3 text-sm font-semibold text-subtext transition hover:border-violet/30 hover:text-foreground disabled:opacity-50"
            >
              {loading ? 'Rewriting…' : 'Try Again →'}
            </button>
          </div>
        )}
      </div>
      )}
    </div>
  );
}
