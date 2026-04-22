'use client';

import { useRef, useState } from 'react';
import { toast } from 'sonner';

/* ─── Types ─────────────────────────────────────────────────────── */
type AvatarId = 'charmer' | 'romantic' | 'smooth' | 'freak';
type InputType = 'photo' | 'bio' | 'story';
type RiskTier = 1 | 2 | 3;

const AVATARS: { id: AvatarId; label: string }[] = [
  { id: 'charmer', label: 'Charmer' },
  { id: 'romantic', label: 'Romantic' },
  { id: 'smooth', label: 'Smooth' },
  { id: 'freak', label: 'Freak' },
];

const RISK_TIERS: { value: RiskTier; label: string; desc: string }[] = [
  { value: 1, label: 'Safe', desc: 'Light teasing' },
  { value: 2, label: 'Edgy', desc: 'Playful challenge' },
  { value: 3, label: 'Bold', desc: 'High tension' },
];

const INPUT_TYPES: { value: InputType; label: string }[] = [
  { value: 'photo', label: 'Photo' },
  { value: 'bio', label: 'Bio' },
  { value: 'story', label: 'Story' },
];

const ANGLE_BOOSTS: { key: 'humor' | 'sarcasm' | 'boldness'; label: string }[] = [
  { key: 'humor', label: 'Humor' },
  { key: 'sarcasm', label: 'Sarcasm' },
  { key: 'boldness', label: 'Boldness' },
];

/* ─── Page ───────────────────────────────────────────────────────── */
export default function PickupPage() {
  const [images, setImages] = useState<{ file: File; preview: string }[]>([]);
  const [lines, setLines] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState<number | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Controls
  const [avatarId, setAvatarId] = useState<AvatarId>('charmer');
  const [riskTier, setRiskTier] = useState<RiskTier>(1);
  const [inputType, setInputType] = useState<InputType>('photo');
  const [detailOverride, setDetailOverride] = useState('');
  const [angleBoost, setAngleBoost] = useState<Record<string, boolean>>({
    humor: false,
    sarcasm: false,
    boldness: false,
  });

  function toggleAngle(key: string) {
    setAngleBoost((prev) => ({ ...prev, [key]: !prev[key] }));
  }

  function handleFiles(files: FileList | null) {
    if (!files) return;
    const newImages = Array.from(files).slice(0, 3 - images.length);
    setImages((prev) => [
      ...prev,
      ...newImages.map((f) => ({ file: f, preview: URL.createObjectURL(f) })),
    ].slice(0, 3));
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

  async function generate() {
    if (images.length === 0) { toast.error('Upload at least one screenshot first.'); return; }
    setLoading(true);
    setLines([]);
    try {
      const encoded = await Promise.all(
        images.map(async ({ file }) => ({
          base64: await toBase64(file),
          mediaType: file.type || 'image/jpeg',
        }))
      );
      const activeAngles = Object.entries(angleBoost).filter(([, v]) => v).map(([k]) => k);
      const res = await fetch('/api/pickup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          images: encoded,
          avatarId,
          riskTier,
          inputType,
          detailOverride: detailOverride.trim() || undefined,
          angleBoost: activeAngles,
        }),
      });
      const data = (await res.json()) as { lines?: string[]; error?: string };
      if (!res.ok) throw new Error(data.error ?? 'Failed');
      setLines(data.lines ?? []);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Something went wrong');
    } finally {
      setLoading(false);
    }
  }

  async function copy(idx: number) {
    await navigator.clipboard.writeText(lines[idx]);
    setCopied(idx);
    setTimeout(() => setCopied(null), 2000);
  }

  return (
    <div className="min-h-screen bg-background px-4 pb-28 pt-8">
      <div className="mx-auto max-w-xl space-y-5">

        {/* Header */}
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-violet/10">
            <svg className="h-5 w-5 text-violet" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M9.813 15.904L9 18.75l-.813-2.846a4.5 4.5 0 00-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 003.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 003.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 00-3.09 3.09zM18.259 8.715L18 9.75l-.259-1.035a3.375 3.375 0 00-2.455-2.456L14.25 6l1.036-.259a3.375 3.375 0 002.455-2.456L18 2.25l.259 1.035a3.375 3.375 0 002.456 2.456L21.75 6l-1.035.259a3.375 3.375 0 00-2.456 2.456z" />
            </svg>
          </div>
          <div className="flex-1">
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-bold text-white">Pickup Lines</h1>
              <span className="rounded-full bg-amber-400/15 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-amber-400">In Dev</span>
            </div>
            <p className="text-sm text-subtext">Upload her profile — AI writes a sharp, specific opener</p>
          </div>
        </div>

        {/* Avatar selector */}
        <div>
          <label className="mb-2 block text-xs font-semibold uppercase tracking-wider text-subtext">Style</label>
          <div className="flex gap-2">
            {AVATARS.map((a) => (
              <button
                key={a.id}
                type="button"
                onClick={() => setAvatarId(a.id)}
                className={`flex-1 rounded-xl border py-2 text-xs font-semibold transition ${
                  avatarId === a.id
                    ? 'border-violet bg-[#1a1025] text-violet'
                    : 'border-white/[0.08] bg-card text-subtext hover:border-violet/30 hover:text-white'
                }`}
              >
                {a.label}
              </button>
            ))}
          </div>
        </div>

        {/* Risk tier */}
        <div>
          <label className="mb-2 block text-xs font-semibold uppercase tracking-wider text-subtext">Risk Level</label>
          <div className="flex gap-2">
            {RISK_TIERS.map((r) => (
              <button
                key={r.value}
                type="button"
                onClick={() => setRiskTier(r.value)}
                className={`flex-1 rounded-xl border px-2 py-2.5 text-center transition ${
                  riskTier === r.value
                    ? 'border-violet bg-[#1a1025]'
                    : 'border-white/[0.08] bg-card hover:border-violet/30'
                }`}
              >
                <p className={`text-xs font-semibold ${riskTier === r.value ? 'text-violet' : 'text-white'}`}>{r.label}</p>
                <p className="mt-0.5 text-[10px] text-subtext">{r.desc}</p>
              </button>
            ))}
          </div>
        </div>

        {/* Input type */}
        <div>
          <label className="mb-2 block text-xs font-semibold uppercase tracking-wider text-subtext">What are you uploading?</label>
          <div className="flex gap-2">
            {INPUT_TYPES.map((t) => (
              <button
                key={t.value}
                type="button"
                onClick={() => setInputType(t.value)}
                className={`flex-1 rounded-xl border py-2 text-xs font-semibold transition ${
                  inputType === t.value
                    ? 'border-violet bg-[#1a1025] text-violet'
                    : 'border-white/[0.08] bg-card text-subtext hover:border-violet/30 hover:text-white'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        {/* Upload area */}
        <div>
          <label className="mb-2 block text-xs font-semibold uppercase tracking-wider text-subtext">Upload screenshots</label>
          <div
            onClick={() => inputRef.current?.click()}
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => { e.preventDefault(); handleFiles(e.dataTransfer.files); }}
            className="cursor-pointer rounded-2xl border-2 border-dashed border-white/[0.08] bg-card p-6 text-center transition hover:border-violet/30 shadow-card"
          >
            <input ref={inputRef} type="file" accept="image/*" multiple className="hidden" onChange={(e) => handleFiles(e.target.files)} />
            <svg className="mx-auto mb-2 h-7 w-7 text-subtext" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5m-13.5-9L12 3m0 0l4.5 4.5M12 3v13.5" />
            </svg>
            <p className="text-sm text-white">
              {images.length === 0 ? 'Tap to upload' : `${images.length}/3 uploaded — tap for more`}
            </p>
            <p className="mt-0.5 text-xs text-subtext">Up to 3 · clearer image = better opener</p>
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
                    className="absolute -right-1.5 -top-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-black/80 text-white/70 hover:text-white"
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
            placeholder="e.g. coffee cup, tattoo, mountain in background..."
            className="w-full rounded-xl border border-white/[0.06] bg-card px-4 py-3 text-sm text-white placeholder:text-subtext/40 outline-none focus:border-violet/40 transition"
          />
          <p className="mt-1 text-xs text-subtext">Force AI to reference this specific detail</p>
        </div>

        {/* Angle Boost */}
        <div>
          <label className="mb-2 block text-xs font-semibold uppercase tracking-wider text-subtext">Angle Boost</label>
          <div className="flex gap-2">
            {ANGLE_BOOSTS.map((b) => (
              <button
                key={b.key}
                type="button"
                onClick={() => toggleAngle(b.key)}
                className={`flex-1 rounded-xl border py-2 text-xs font-semibold transition ${
                  angleBoost[b.key]
                    ? 'border-violet bg-[#1a1025] text-violet'
                    : 'border-white/[0.08] bg-card text-subtext hover:border-violet/30 hover:text-white'
                }`}
              >
                {b.label}
              </button>
            ))}
          </div>
        </div>

        {/* Generate button */}
        <button
          type="button"
          onClick={() => void generate()}
          disabled={loading || images.length === 0}
          className="w-full rounded-xl bg-accent py-3.5 text-sm font-bold text-black transition disabled:opacity-50 hover:shadow-glow"
        >
          {loading ? 'Generating…' : 'Generate Opener ✨'}
        </button>

        {/* Results */}
        {lines.length > 0 && (
          <div className="space-y-3">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-subtext">Your openers</h2>
            {lines.map((line, i) => (
              <div key={i} className="flex items-start gap-3 rounded-2xl border border-white/[0.06] bg-card p-4 shadow-card">
                <span className="mt-0.5 shrink-0 text-xs font-bold text-violet">{i + 1}</span>
                <p className="flex-1 text-sm leading-relaxed text-white">{line}</p>
                <button
                  type="button"
                  onClick={() => void copy(i)}
                  className="shrink-0 rounded-lg border border-white/10 bg-white/5 px-3 py-1.5 text-xs font-semibold text-white transition hover:border-violet/40 hover:text-violet"
                >
                  {copied === i ? 'Copied!' : 'Copy'}
                </button>
              </div>
            ))}

            {/* Try Again */}
            <button
              type="button"
              onClick={() => void generate()}
              disabled={loading}
              className="mt-1 w-full rounded-xl border border-white/[0.08] bg-card py-3 text-sm font-semibold text-subtext transition hover:border-violet/30 hover:text-white disabled:opacity-50"
            >
              {loading ? 'Generating…' : 'Try Again →'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
