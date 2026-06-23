'use client';

import Link from 'next/link';
import { useRef, useState } from 'react';
import { toast } from 'sonner';

import { PaywallModal } from '@/components/PaywallModal';
import { PromptCounter } from '@/components/PromptCounter';
import { ResponseCard } from '@/components/ResponseCard';
import { phCapture } from '@/lib/posthog-client';
import { useUsageGate } from '@/lib/use-usage-gate';

type ContentType = 'photo' | 'bio' | 'story';
type OpenerKey = 'option_a' | 'option_b' | 'option_c';

const OPENER_KEYS: OpenerKey[] = ['option_a', 'option_b', 'option_c'];

const CONTENT_TYPES: { value: ContentType; label: string; desc: string }[] = [
  { value: 'photo', label: 'Photo', desc: 'Her photo or appearance' },
  { value: 'bio', label: 'Bio', desc: 'Her bio text' },
  { value: 'story', label: 'Story', desc: 'She posted a story' },
];

const LINE_LABELS = ['A', 'B', 'C'] as const;

/** If API returns one blob, split a/b/c client-side (pickup page only). */
function normalizePickupLines(lines: string[]): string[] {
  if (lines.length === 3) return lines;
  if (lines.length !== 1) return lines;
  const blob = lines[0].trim();
  const inner = (blob.match(/\{([\s\S]*)\}/)?.[1] ?? blob).trim();
  const out: string[] = [];
  for (const label of ['a', 'b', 'c']) {
    const match = inner.match(
      new RegExp(`\\b${label}\\s*:\\s*([\\s\\S]*?)(?=,\\s*[bc]\\s*:|$)`, 'i'),
    );
    if (match) {
      out.push(
        match[1]
          .trim()
          .replace(/^["']|["']$/g, '')
          .replace(/\}+$/g, '')
          .trim(),
      );
    }
  }
  return out.length === 3 ? out : lines;
}

export default function PickupPage() {
  const { eu, usageLoading, paywall, setPaywall, isFreeUser, atLimit, refreshUsage } = useUsageGate();
  const [images, setImages] = useState<{ file: File; preview: string }[]>([]);
  const [lines, setLines] = useState<string[]>([]);
  const [lineOverrides, setLineOverrides] = useState<Partial<Record<OpenerKey, string>>>({});
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState<number | null>(null);
  const [detailOverride, setDetailOverride] = useState('');
  const [contentType, setContentType] = useState<ContentType>('photo');
  const [variationSeed, setVariationSeed] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  function handleFiles(files: FileList | null) {
    if (!files) return;
    const newImages = Array.from(files).slice(0, 3 - images.length);
    setImages((prev) => [
      ...prev,
      ...newImages.map((f) => ({ file: f, preview: URL.createObjectURL(f) })),
    ].slice(0, 3));
    if (newImages.length > 0) {
      phCapture('screenshot_uploaded', { surface: 'pickup', count: newImages.length });
    }
  }

  function removeImage(idx: number) {
    setImages((prev) => {
      URL.revokeObjectURL(prev[idx].preview);
      return prev.filter((_, i) => i !== idx);
    });
  }

  async function toBase64(file: File): Promise<string> {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve((reader.result as string).split(',')[1]);
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  }

  async function generate(seed = 0) {
    if (images.length === 0) { toast.error('Upload at least one screenshot first.'); return; }
    if (atLimit) { setPaywall(true); return; }
    setLoading(true);
    setLines([]);
    setLineOverrides({});
    try {
      const encoded = await Promise.all(
        images.map(async ({ file }) => ({
          base64: await toBase64(file),
          mediaType: file.type || 'image/jpeg',
        }))
      );
      const res = await fetch('/api/pickup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          images: encoded,
          contentType,
          detailOverride: detailOverride.trim() || undefined,
          variationSeed: seed,
        }),
      });
      
      // Check for paywall FIRST — 402 means out of credits
      if (res.status === 402) {
        setPaywall(true);
        void refreshUsage();
        return;
      }
      
      const data = (await res.json()) as { lines?: string[]; error?: string; code?: string };
      
      // Also check response code as fallback
      if (data.code === 'PAYWALL') {
        setPaywall(true);
        void refreshUsage();
        return;
      }
      
      if (!res.ok) throw new Error(data.error ?? 'Failed');
      setLines(normalizePickupLines(data.lines ?? []));
      phCapture('pickup_generated', { content_type: contentType });
      void refreshUsage();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Something went wrong');
    } finally {
      setLoading(false);
    }
  }

  function tryAgain() {
    const next = variationSeed + 1;
    setVariationSeed(next);
    void generate(next);
  }

  function openerText(idx: number): string {
    const key = OPENER_KEYS[idx];
    if (!key) return lines[idx] ?? '';
    return lineOverrides[key] ?? lines[idx] ?? '';
  }

  async function copy(idx: number) {
    const text = openerText(idx);
    if (!text) return;
    await navigator.clipboard.writeText(text);
    setCopied(idx);
    setTimeout(() => setCopied(null), 2000);
  }

  return (
    <div className="min-h-screen bg-background px-4 pb-28 pt-8">
      {usageLoading ? (
        <div className="flex min-h-[50vh] items-center justify-center text-subtext">Loading…</div>
      ) : (
      <div className="mx-auto max-w-xl space-y-5">

        {/* Header */}
        <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-violet/10">
            <svg className="h-5 w-5 text-violet" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M9.813 15.904L9 18.75l-.813-2.846a4.5 4.5 0 00-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 003.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 003.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 00-3.09 3.09zM18.259 8.715L18 9.75l-.259-1.035a3.375 3.375 0 00-2.455-2.456L14.25 6l1.036-.259a3.375 3.375 0 002.455-2.456L18 2.25l.259 1.035a3.375 3.375 0 002.456 2.456L21.75 6l-1.035.259a3.375 3.375 0 00-2.456 2.456z" />
            </svg>
          </div>
          <div className="flex-1">
            <div className="flex items-center gap-2">
              <h1 className="font-display text-2xl font-semibold tracking-tight text-foreground">Pickup Lines</h1>
              <span className="rounded-full bg-amber-400/15 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-amber-400">In Dev</span>
            </div>
            <p className="text-sm text-subtext">Upload her profile. Get 3 openers written just for her.</p>
          </div>
        </div>
          <PromptCounter usage={eu} />
        </div>

        {/* Out-of-credits banner */}
        {atLimit ? (
          <div className="rounded-2xl border border-red-500/20 bg-red-500/5 px-4 py-3">
            <div className="flex items-center gap-3">
              <div className="flex-1">
                <p className="text-sm font-semibold text-white">You&apos;ve run out of responses today</p>
                <p className="mt-0.5 text-xs text-subtext">Upgrade to keep generating openers.</p>
              </div>
              <Link href="/upgrade" className="shrink-0 rounded-xl bg-red-500 px-5 py-2.5 text-xs font-bold text-white shadow-lg shadow-red-500/20 transition hover:bg-red-400">
                Upgrade Now
              </Link>
            </div>
          </div>
        ) : null}

        {/* Content type selector */}
        <div>
          <label className="mb-2 block text-xs font-semibold uppercase tracking-wider text-subtext">What are you uploading?</label>
          <div className="flex gap-2">
            {CONTENT_TYPES.map((t) => (
              <button
                key={t.value}
                type="button"
                onClick={() => setContentType(t.value)}
                className={`flex-1 rounded-xl border py-2.5 text-center transition ${
                  contentType === t.value
                    ? 'border-accent bg-accent text-white shadow-glow-sm'
                    : 'border-white/[0.08] bg-card hover:border-accent/30'
                }`}
              >
                <p className={`text-xs font-semibold ${contentType === t.value ? 'text-white' : 'text-foreground'}`}>{t.label}</p>
                <p className={`mt-0.5 text-[10px] leading-tight ${contentType === t.value ? 'text-white/80' : 'text-subtext'}`}>{t.desc}</p>
              </button>
            ))}
          </div>
        </div>

        {/* Upload */}
        <div>
          <div
            onClick={() => inputRef.current?.click()}
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => { e.preventDefault(); handleFiles(e.dataTransfer.files); }}
            className="cursor-pointer rounded-2xl border-2 border-dashed border-white/[0.08] bg-card p-8 text-center transition hover:border-violet/30 shadow-card"
          >
            <input ref={inputRef} type="file" accept="image/*" multiple className="hidden" onChange={(e) => handleFiles(e.target.files)} />
            <svg className="mx-auto mb-3 h-8 w-8 text-subtext" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5m-13.5-9L12 3m0 0l4.5 4.5M12 3v13.5" />
            </svg>
            <p className="text-sm text-foreground">
              {images.length === 0 ? 'Tap to upload her profile, bio, or pic' : `${images.length}/3 uploaded — tap to add more`}
            </p>
            <p className="mt-1 text-xs text-subtext">Up to 3 screenshots · clearer image = sharper opener</p>
          </div>

          {images.length > 0 && (
            <div className="mt-3 flex gap-3">
              {images.map((img, i) => (
                <div key={i} className="relative">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={img.preview} alt="" className="h-20 w-20 rounded-xl object-cover" />
                  <button
                    type="button"
                    onClick={() => removeImage(i)}
                    className="absolute -right-1.5 -top-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-accent text-white hover:brightness-110"
                  >×</button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Detail Override */}
        <div>
          <label className="mb-2 block text-xs font-semibold uppercase tracking-wider text-subtext">
            Detail Override <span className="normal-case font-normal text-subtext/60">(optional)</span>
          </label>
          <input
            type="text"
            value={detailOverride}
            onChange={(e) => setDetailOverride(e.target.value)}
            placeholder="e.g. coffee cup, tattoo, background, outfit…"
            className="w-full rounded-xl border border-white/[0.06] bg-card px-4 py-3 text-sm text-foreground placeholder:text-subtext/40 outline-none focus:border-violet/40 transition"
          />
          <p className="mt-1 text-xs text-subtext">Force AI to build the opener around this specific detail</p>
        </div>

        {/* Generate */}
        <button
          type="button"
          onClick={() => void generate(0)}
          disabled={loading || images.length === 0 || atLimit}
          className="w-full rounded-xl bg-accent py-3.5 text-sm font-bold text-white transition disabled:opacity-50 hover:shadow-glow"
        >
          {atLimit ? 'Out of prompts — Upgrade' : loading ? 'Generating…' : 'Generate Lines ✨'}
        </button>

        {/* Results */}
        {lines.length > 0 && (
          <div className="space-y-3">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-subtext">Your openers</h2>
            {lines.map((line, i) => {
              const key = OPENER_KEYS[i]!;
              const displayText = lineOverrides[key] ?? line;
              return (
                <div key={key} className="relative">
                  <ResponseCard
                    label={`Option ${LINE_LABELS[i]}`}
                    text={displayText}
                    selected={copied === i}
                    onSelect={() => void copy(i)}
                    secretAdminEdit={eu?.isAdmin === true}
                    onAdminBodyChange={(next) =>
                      setLineOverrides((o) => ({ ...o, [key]: next }))
                    }
                  />
                  {eu?.isAdmin !== true && copied === i ? (
                    <p className="mt-1 text-right text-[10px] font-medium text-violet">Copied!</p>
                  ) : null}
                </div>
              );
            })}

            <button
              type="button"
              onClick={tryAgain}
              disabled={loading || atLimit}
              className="mt-1 w-full rounded-xl border border-white/[0.08] bg-card py-3 text-sm font-semibold text-subtext transition hover:border-violet/30 hover:text-foreground disabled:opacity-50"
            >
              {loading ? 'Generating…' : 'Try Again →'}
            </button>
          </div>
        )}
      </div>
      )}
      <PaywallModal
        open={paywall}
        onClose={() => setPaywall(false)}
        isFreeUser={isFreeUser}
        requireSubscription={isFreeUser}
      />
    </div>
  );
}
