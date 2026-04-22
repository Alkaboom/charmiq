'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';

import { useDevPreview } from '@/components/DevPreviewProvider';

export default function IcebreakerPage() {
  const { isDevMode } = useDevPreview();
  const router = useRouter();
  const [images, setImages] = useState<{ file: File; preview: string }[]>([]);
  const [lines, setLines] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState<number | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!isDevMode) {
      router.replace('/dashboard');
    }
  }, [isDevMode, router]);

  if (!isDevMode) return null;

  function handleFiles(files: FileList | null) {
    if (!files) return;
    const newImages = Array.from(files).slice(0, 3 - images.length);
    setImages((prev) =>
      [...prev, ...newImages.map((f) => ({ file: f, preview: URL.createObjectURL(f) }))].slice(0, 3)
    );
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
    if (images.length === 0) { toast.error('Upload at least one screenshot.'); return; }
    setLoading(true);
    setLines([]);
    try {
      const encoded = await Promise.all(
        images.map(async ({ file }) => ({
          base64: await toBase64(file),
          mediaType: file.type || 'image/jpeg',
        }))
      );
      const res = await fetch('/api/icebreaker', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ images: encoded }),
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
      <div className="mx-auto max-w-xl">
        {/* Header */}
        <div className="mb-8 flex items-center gap-3">
          <div className="relative flex h-10 w-10 items-center justify-center rounded-xl bg-accent/10">
            <svg className="h-5 w-5 text-accent" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M8.625 9.75a.375.375 0 11-.75 0 .375.375 0 01.75 0zm0 0H8.25m4.125 0a.375.375 0 11-.75 0 .375.375 0 01.75 0zm0 0H12m4.125 0a.375.375 0 11-.75 0 .375.375 0 01.75 0zm0 0h-.375m-13.5 3.01c0 1.6 1.123 2.994 2.707 3.227 1.087.16 2.185.283 3.293.369V21l4.184-4.183a1.14 1.14 0 01.778-.332 48.294 48.294 0 005.83-.498c1.585-.233 2.708-1.626 2.708-3.228V6.741c0-1.602-1.123-2.995-2.707-3.228A48.394 48.394 0 0012 3c-2.392 0-4.744.175-7.043.513C3.373 3.746 2.25 5.14 2.25 6.741v6.018z" />
            </svg>
          </div>
          <div className="flex-1">
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-bold text-white">Icebreaker</h1>
              <span className="rounded-full bg-amber-400/15 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-amber-400">
                DEV
              </span>
            </div>
            <p className="text-sm text-subtext">Restart a cold conversation</p>
          </div>
        </div>

        {/* Dev notice */}
        <div className="mb-6 rounded-xl border border-amber-400/20 bg-amber-400/5 px-4 py-3">
          <p className="text-xs text-amber-400">
            This feature is in active development and only visible in DEV mode. Not accessible to regular users.
          </p>
        </div>

        {/* Upload */}
        <div
          onClick={() => inputRef.current?.click()}
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => { e.preventDefault(); handleFiles(e.dataTransfer.files); }}
          className="cursor-pointer rounded-2xl border-2 border-dashed border-white/10 bg-card p-8 text-center transition hover:border-accent/30"
        >
          <input
            ref={inputRef}
            type="file"
            accept="image/*"
            multiple
            className="hidden"
            onChange={(e) => handleFiles(e.target.files)}
          />
          <svg className="mx-auto mb-3 h-8 w-8 text-subtext" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5m-13.5-9L12 3m0 0l4.5 4.5M12 3v13.5" />
          </svg>
          <p className="text-sm text-white">
            {images.length === 0 ? 'Upload screenshots of the dead conversation' : `${images.length}/3 uploaded`}
          </p>
          <p className="mt-1 text-xs text-subtext">Up to 3 screenshots</p>
        </div>

        {images.length > 0 && (
          <div className="mt-4 flex gap-3">
            {images.map((img, i) => (
              <div key={i} className="relative">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={img.preview} alt="" className="h-20 w-20 rounded-xl object-cover" />
                <button
                  type="button"
                  onClick={() => removeImage(i)}
                  className="absolute -right-1.5 -top-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-black/80 text-white/70 hover:text-white"
                >
                  ×
                </button>
              </div>
            ))}
          </div>
        )}

        <button
          type="button"
          onClick={() => void generate()}
          disabled={loading || images.length === 0}
          className="mt-6 w-full rounded-xl bg-accent py-3.5 text-sm font-bold text-black transition disabled:opacity-50 hover:shadow-glow"
        >
          {loading ? 'Generating…' : 'Generate Icebreakers ✨'}
        </button>

        {lines.length > 0 && (
          <div className="mt-6 space-y-3">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-subtext">Restart messages</h2>
            {lines.map((line, i) => (
              <div key={i} className="flex items-start gap-3 rounded-2xl border border-accent/20 bg-card p-4">
                <span className="mt-0.5 shrink-0 text-xs font-bold text-accent">{i + 1}</span>
                <p className="flex-1 text-sm leading-relaxed text-white">{line}</p>
                <button
                  type="button"
                  onClick={() => void copy(i)}
                  className="shrink-0 rounded-lg border border-white/10 bg-white/5 px-3 py-1.5 text-xs font-semibold text-white transition hover:border-accent/40 hover:text-accent"
                >
                  {copied === i ? 'Copied!' : 'Copy'}
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
