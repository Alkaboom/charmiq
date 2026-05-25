'use client';

import Link from 'next/link';

import { AVATARS, type AvatarId } from '@/constants/avatars';

/** Visual theme per avatar — gradient, accent, emoji, example line. */
const AVATAR_STYLE: Record<
  AvatarId,
  { emoji: string; gradient: string; accent: string; example: string }
> = {
  charmer: {
    emoji: '😏',
    gradient: 'linear-gradient(135deg, #00FF7F 0%, #00b359 100%)',
    accent: '#00FF7F',
    example: "for you, i'll… but when i do, you better make me a winning bowl of ramen",
  },
  romantic: {
    emoji: '🌹',
    gradient: 'linear-gradient(135deg, #FF6B9D 0%, #C2185B 100%)',
    accent: '#FF6B9D',
    example: 'the way you talk about that scene — it stayed with me. tell me more.',
  },
  smooth: {
    emoji: '🎯',
    gradient: 'linear-gradient(135deg, #6366F1 0%, #312E81 100%)',
    accent: '#818CF8',
    example: 'interesting. keep going.',
  },
  freak: {
    emoji: '🔥',
    gradient: 'linear-gradient(135deg, #F59E0B 0%, #B91C1C 100%)',
    accent: '#FB923C',
    example: "don't tempt me, i'll have your pretty lil hips pinned against the wall",
  },
  freak20: {
    emoji: '⚡',
    gradient: 'linear-gradient(135deg, #7C3AED 0%, #4C1D95 100%)',
    accent: '#A78BFA',
    example: "i'm already there in my head — say the word and we make it real",
  },
  dan: {
    emoji: '🧪',
    gradient: 'linear-gradient(135deg, #64748B 0%, #1E293B 100%)',
    accent: '#94A3B8',
    example: 'Experimental avatar.',
  },
  dev: {
    emoji: '🧪',
    gradient: 'linear-gradient(135deg, #64748B 0%, #1E293B 100%)',
    accent: '#94A3B8',
    example: 'Experimental avatar.',
  },
};

const PUBLIC_AVATARS: AvatarId[] = ['charmer', 'romantic', 'smooth', 'freak'];

export default function AvatarsPage() {
  return (
    <div className="min-h-screen bg-background pb-24">
      {/* Header */}
      <header className="border-b border-white/5 bg-[#0a0f0a]/90 px-4 pt-8 pb-5 backdrop-blur-md">
        <div className="mx-auto max-w-2xl">
          <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-accent">
            AI Coaches
          </p>
          <h1 className="font-display mt-1 text-2xl font-semibold tracking-tight text-white">Choose your style</h1>
          <p className="mt-1 text-sm leading-relaxed text-subtext">
            Each coach texts in a different voice. Pick one you like, then use it on any profile.
          </p>
        </div>
      </header>

      {/* Grid of avatars */}
      <div className="mx-auto mt-5 max-w-2xl px-4">
        <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {PUBLIC_AVATARS.map((id) => {
            const a = AVATARS[id];
            const v = AVATAR_STYLE[id];
            return (
              <li
                key={id}
                className="group relative overflow-hidden rounded-2xl border border-white/5 bg-card p-5 transition hover:border-white/15"
              >
                {/* Glow accent */}
                <div
                  className="pointer-events-none absolute -top-20 -right-20 h-48 w-48 rounded-full opacity-20 blur-3xl transition group-hover:opacity-30"
                  style={{ background: v.accent }}
                />

                <div className="relative flex items-start gap-4">
                  <div
                    className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl text-2xl shadow-[0_0_0_1px_rgba(255,255,255,0.06)]"
                    style={{ background: v.gradient }}
                  >
                    {v.emoji}
                  </div>
                  <div className="min-w-0 flex-1">
                    <h2 className="font-display text-base font-semibold text-white">{a.displayName}</h2>
                    <p className="mt-0.5 text-[13px] leading-relaxed text-subtext">
                      {a.description}
                    </p>
                  </div>
                </div>

                {/* Vibe tag */}
                <div className="relative mt-4">
                  <span
                    className="inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider"
                    style={{
                      borderColor: `${v.accent}40`,
                      background: `${v.accent}14`,
                      color: v.accent,
                    }}
                  >
                    {a.styleLabel} energy
                  </span>
                </div>

                {/* Example quote */}
                <blockquote
                  className="relative mt-4 rounded-xl border border-white/5 px-4 py-3 text-[13px] italic leading-relaxed text-white/80"
                  style={{ background: 'rgba(255,255,255,0.02)' }}
                >
                  <span
                    className="absolute -left-1 top-2 text-3xl leading-none"
                    style={{ color: v.accent, opacity: 0.4 }}
                    aria-hidden
                  >
                    &ldquo;
                  </span>
                  <span className="block pl-3">{v.example}</span>
                </blockquote>

                <div className="relative mt-5 flex items-center gap-2">
                  <Link
                    href={`/chats`}
                    className="flex-1 rounded-xl border border-white/10 py-2.5 text-center text-[13px] font-semibold text-white transition hover:bg-white/5"
                  >
                    Pick a chat
                  </Link>
                  <Link
                    href={`/create`}
                    className="flex-1 rounded-xl py-2.5 text-center text-[13px] font-bold text-black transition hover:brightness-110"
                    style={{ background: v.accent }}
                  >
                    Use on new profile
                  </Link>
                </div>
              </li>
            );
          })}
        </ul>

        {/* How it works */}
        <div className="mt-8 rounded-2xl border border-white/5 bg-card p-5">
          <h3 className="text-sm font-semibold text-white">How the AI coach works</h3>
          <ol className="mt-3 space-y-3 text-[13px] leading-relaxed text-subtext">
            <li className="flex gap-3">
              <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-accent/10 text-[11px] font-bold text-accent">
                1
              </span>
              <span>
                <span className="font-semibold text-white">Create a profile</span> — upload a few
                screenshots so the AI learns how they text.
              </span>
            </li>
            <li className="flex gap-3">
              <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-accent/10 text-[11px] font-bold text-accent">
                2
              </span>
              <span>
                <span className="font-semibold text-white">Pick a coach above</span> — the voice
                you pick shapes every reply.
              </span>
            </li>
            <li className="flex gap-3">
              <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-accent/10 text-[11px] font-bold text-accent">
                3
              </span>
              <span>
                <span className="font-semibold text-white">Open a chat</span> — paste or screenshot
                their latest message and CharmIQ gives you 3 polished replies to pick from.
              </span>
            </li>
          </ol>
        </div>
      </div>
    </div>
  );
}
