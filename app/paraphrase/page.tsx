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
  const [results, setResults] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState<number | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!text.trim()) { toast.error('Type something to rephrase first.'); return; }
    setLoading(true);
    setResults([]);
    setCopied(null);
    try {
      const res = await fetch('/api/paraphrase', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text, avatarId }),
      });
      const data = (await res.json()) as { results?: string[]; error?: string };
      if (!res.ok) throw new Error(data.error ?? 'Something went wrong');
      setResults(data.results ?? []);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to paraphrase');
    } finally {
      setLoading(false);
    }
  }

  async function copy(idx: number) {
    if (!results[idx]) return;
    await navigator.clipboard.writeText(results[idx]);
    setCopied(idx);
    setTimeout(() => setCopied(null), 2000);
  }

  return (
    <div className="min-h-screen bg-background px-4 pb-28 pt-8">
      <div className="mx-auto max-w-xl">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet/10">
              <svg className="h-5 w-5 text-violet" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M16.862 4.487l1.687-1.688a1.875 1.875 0 112.652 2.652L10.582 16.07a4.5 4.5 0 01-1.897 1.13L6 18l.8-2.685a4.5 4.5 0 011.13-1.897l8.932-8.931zm0 0L19.5 7.125M18 14v4.75A2.25 2.25 0 0115.75 21H5.25A2.25 2.25 0 013 18.75V8.25A2.25 2.25 0 015.25 6H10" />
              </svg>
            </div>
            <div>
              <h1 className="text-2xl font-bold text-white">Paraphraser</h1>
              <p className="text-sm text-subtext">Rephrase your message in any style — get 3 options</p>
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
              className="w-full resize-none rounded-2xl border border-white/[0.06] bg-card px-4 py-3 text-sm text-white placeholder:text-subtext/50 outline-none focus:border-violet/40 transition shadow-card"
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
                      ? 'border-violet bg-[#1a1025] shadow-glow-violet-sm'
                      : 'border-white/[0.08] bg-card hover:border-violet/30'
                  }`}
                >
                  <p className={`text-sm font-semibold ${avatarId === a.id ? 'text-violet' : 'text-white'}`}>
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

        {/* Results — 3 options */}
        {results.length > 0 && (
          <div className="mt-6 space-y-3">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-subtext">Your options</h2>
            {results.map((result, i) => (
              <div
                key={i}
                className="flex items-start gap-3 rounded-2xl border border-white/[0.06] bg-card p-4 shadow-card"
              >
                <span className="mt-0.5 shrink-0 text-xs font-bold text-violet">{i + 1}</span>
                <p className="flex-1 text-sm leading-relaxed text-white">{result}</p>
                <button
                  type="button"
                  onClick={() => void copy(i)}
                  className="shrink-0 rounded-lg border border-white/10 bg-white/5 px-3 py-1.5 text-xs font-semibold text-white transition hover:border-violet/40 hover:text-violet"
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
