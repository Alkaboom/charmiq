'use client';

import { useState } from 'react';
import { toast } from 'sonner';

const AVATARS = [
  { id: 'charmer', label: 'Charmer', desc: 'Witty & magnetic' },
  { id: 'romantic', label: 'Romantic', desc: 'Deep & warm' },
  { id: 'smooth', label: 'Smooth', desc: 'Composed & cool' },
  { id: 'freak', label: 'Freak', desc: 'Bold & spicy' },
] as const;

type AvatarId = (typeof AVATARS)[number]['id'];

export default function ParaphrasePage() {
  const [text, setText] = useState('');
  const [avatarId, setAvatarId] = useState<AvatarId>('charmer');
  const [result, setResult] = useState('');
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!text.trim()) { toast.error('Type something to rephrase first.'); return; }
    setLoading(true);
    setResult('');
    setCopied(false);
    try {
      const res = await fetch('/api/paraphrase', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text, avatarId }),
      });
      const data = (await res.json()) as { result?: string; error?: string };
      if (!res.ok) throw new Error(data.error ?? 'Something went wrong');
      setResult(data.result ?? '');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to paraphrase');
    } finally {
      setLoading(false);
    }
  }

  async function copy() {
    if (!result) return;
    await navigator.clipboard.writeText(result);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <div className="min-h-screen bg-background px-4 pb-28 pt-8">
      <div className="mx-auto max-w-xl">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-accent/10">
              <svg className="h-5 w-5 text-accent" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M16.862 4.487l1.687-1.688a1.875 1.875 0 112.652 2.652L10.582 16.07a4.5 4.5 0 01-1.897 1.13L6 18l.8-2.685a4.5 4.5 0 011.13-1.897l8.932-8.931zm0 0L19.5 7.125M18 14v4.75A2.25 2.25 0 0115.75 21H5.25A2.25 2.25 0 013 18.75V8.25A2.25 2.25 0 015.25 6H10" />
              </svg>
            </div>
            <div>
              <h1 className="text-2xl font-bold text-white">Paraphraser</h1>
              <p className="text-sm text-subtext">Rephrase your message in any style</p>
            </div>
          </div>
        </div>

        <form onSubmit={(e) => void handleSubmit(e)} className="space-y-5">
          {/* Text input */}
          <div>
            <label className="mb-2 block text-xs font-semibold uppercase tracking-wider text-subtext">
              What do you want to say?
            </label>
            <textarea
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Type what you want to say..."
              rows={4}
              className="w-full resize-none rounded-2xl border border-white/5 bg-card px-4 py-3 text-sm text-white placeholder:text-subtext/50 outline-none focus:border-accent/40 transition"
            />
          </div>

          {/* Avatar picker */}
          <div>
            <label className="mb-3 block text-xs font-semibold uppercase tracking-wider text-subtext">
              Pick your style
            </label>
            <div className="grid grid-cols-2 gap-2.5">
              {AVATARS.map((a) => (
                <button
                  key={a.id}
                  type="button"
                  onClick={() => setAvatarId(a.id)}
                  className={`rounded-xl border p-3 text-left transition ${
                    avatarId === a.id
                      ? 'border-accent bg-accent/10 shadow-[0_0_12px_rgba(0,255,127,0.15)]'
                      : 'border-white/5 bg-card hover:border-accent/30'
                  }`}
                >
                  <p className={`text-sm font-semibold ${avatarId === a.id ? 'text-accent' : 'text-white'}`}>
                    {a.label}
                  </p>
                  <p className="mt-0.5 text-xs text-subtext">{a.desc}</p>
                </button>
              ))}
            </div>
          </div>

          {/* Submit */}
          <button
            type="submit"
            disabled={loading || !text.trim()}
            className="w-full rounded-xl bg-accent py-3.5 text-sm font-bold text-black transition disabled:opacity-50 hover:shadow-glow"
          >
            {loading ? 'Rephrasing…' : 'Paraphrase ✨'}
          </button>
        </form>

        {/* Result */}
        {result && (
          <div className="mt-6 rounded-2xl border border-accent/20 bg-card p-5">
            <div className="flex items-start justify-between gap-3">
              <p className="flex-1 text-sm leading-relaxed text-white">{result}</p>
              <button
                type="button"
                onClick={() => void copy()}
                className="shrink-0 rounded-lg border border-white/10 bg-white/5 px-3 py-1.5 text-xs font-semibold text-white transition hover:border-accent/40 hover:text-accent"
              >
                {copied ? 'Copied!' : 'Copy'}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
