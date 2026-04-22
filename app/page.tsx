'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useRef } from 'react';

import { InstallAppButton } from '@/components/InstallAppButton';
import { createClient } from '@/lib/supabase/client';

/* ─── Scroll-fade hook ─────────────────────────────────────────────────── */
function useFadeIn() {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const obs = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          el.classList.add('fade-in-visible');
          obs.disconnect();
        }
      },
      { threshold: 0.12 },
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);
  return ref;
}

/* ─── Reusable fade wrapper ────────────────────────────────────────────── */
function FadeSection({
  children,
  className = '',
  delay = 0,
}: {
  children: React.ReactNode;
  className?: string;
  delay?: number;
}) {
  const ref = useFadeIn();
  return (
    <div
      ref={ref}
      className={`fade-in-section ${className}`}
      style={{ transitionDelay: `${delay}ms` }}
    >
      {children}
    </div>
  );
}

/* ─── Icons ────────────────────────────────────────────────────────────── */
function IconUpload() {
  return (
    <svg className="h-7 w-7" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5m-13.5-9L12 3m0 0l4.5 4.5M12 3v13.5" />
    </svg>
  );
}
function IconPersona() {
  return (
    <svg className="h-7 w-7" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 6a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0zM4.501 20.118a7.5 7.5 0 0114.998 0A17.933 17.933 0 0112 21.75c-2.676 0-5.216-.584-7.499-1.632z" />
    </svg>
  );
}
function IconReply() {
  return (
    <svg className="h-7 w-7" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M7.5 8.25h9m-9 3H12m-9.75 1.51c0 1.6 1.123 2.994 2.707 3.227 1.129.166 2.27.293 3.423.379.35.026.67.21.865.501L12 21l2.755-4.133a1.14 1.14 0 01.865-.501 48.172 48.172 0 003.423-.379c1.584-.233 2.707-1.626 2.707-3.228V6.741c0-1.602-1.123-2.995-2.707-3.228A48.394 48.394 0 0012 3c-2.392 0-4.744.175-7.043.513C3.373 3.746 2.25 5.14 2.25 6.741v6.018z" />
    </svg>
  );
}
function IconCheck() {
  return (
    <svg className="h-4 w-4 shrink-0 text-accent" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5" />
    </svg>
  );
}
function IconStar() {
  return (
    <svg className="h-4 w-4 text-accent" fill="currentColor" viewBox="0 0 20 20">
      <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
    </svg>
  );
}

/* ═══════════════════════════════════════════════════════════════════════════
   PAGE
═══════════════════════════════════════════════════════════════════════════ */
export default function LandingPage() {
  const router = useRouter();

  // Defensive OAuth handling. If Supabase fell back to the Site URL (this page)
  // instead of honouring our `redirectTo`, the OAuth code lands here as `?code=...`.
  // Forward it to /auth/callback so the server route can exchange it for a session
  // cookie. Also: if we already have a session, jump to /dashboard.
  useEffect(() => {
    if (typeof window === 'undefined') return;

    const params = new URLSearchParams(window.location.search);
    const code = params.get('code');
    if (code) {
      window.location.replace(
        `/auth/callback?code=${encodeURIComponent(code)}&next=${encodeURIComponent('/dashboard')}`,
      );
      return;
    }

    const supabase = createClient();
    supabase.auth.getSession().then(({ data }) => {
      if (data.session) {
        router.replace('/dashboard');
      }
    });
  }, [router]);

  return (
    <>
      {/* Global fade-in styles injected as a style tag */}
      <style>{`
        .fade-in-section {
          opacity: 0;
          transform: translateY(28px);
          transition: opacity 0.65s ease, transform 0.65s ease;
        }
        .fade-in-visible {
          opacity: 1;
          transform: translateY(0);
        }
        html { scroll-behavior: smooth; }
      `}</style>

      <div style={{ background: '#0A0A0F', color: '#FFFFFF', fontFamily: 'Inter, system-ui, sans-serif' }} className="min-h-screen overflow-x-hidden">

        {/* ── NAV ──────────────────────────────────────────────────────── */}
        <nav className="fixed top-0 left-0 right-0 z-50 flex items-center justify-between px-6 py-4 backdrop-blur-md border-b border-white/[0.06]" style={{ background: 'rgba(10,10,15,0.85)' }}>
          <span className="text-xl font-bold tracking-tight" style={{ color: '#00FF7F' }}>
            CharmIQ
          </span>
          <div className="hidden md:flex items-center gap-8 text-sm" style={{ color: '#888888' }}>
            <a href="#how-it-works" className="hover:text-white transition-colors">Features</a>
            <a href="#pricing" className="hover:text-white transition-colors">Pricing</a>
            <Link href="/login" className="hover:text-white transition-colors">Login</Link>
            <Link
              href="/login"
              className="rounded-full px-5 py-2 text-sm font-semibold transition-all hover:brightness-110"
              style={{ background: '#00FF7F', color: '#000000' }}
            >
              Get Started
            </Link>
          </div>
          {/* Mobile CTA */}
          <Link
            href="/login"
            className="md:hidden rounded-full px-4 py-2 text-xs font-semibold"
            style={{ background: '#00FF7F', color: '#000000' }}
          >
            Get Started
          </Link>
        </nav>

        {/* ── HERO ─────────────────────────────────────────────────────── */}
        <section className="relative overflow-hidden flex flex-col items-center justify-center text-center pt-36 pb-28 px-6">
          {/* Glow blob */}
          <div className="pointer-events-none absolute top-0 left-1/2 -translate-x-1/2 h-[500px] w-[700px] max-w-[100vw] rounded-full opacity-10 blur-[120px]" style={{ background: '#00FF7F' }} />

          <FadeSection>
            <div className="inline-flex items-center gap-2 rounded-full border border-white/10 px-4 py-1.5 text-xs mb-8" style={{ color: '#00FF7F', background: 'rgba(0,255,127,0.06)' }}>
              <span className="h-1.5 w-1.5 rounded-full animate-pulse" style={{ background: '#00FF7F' }} />
              AI Dating Coach · 10,000+ messages coached
            </div>
          </FadeSection>

          <FadeSection delay={80}>
            <h1 className="text-5xl sm:text-6xl md:text-7xl font-extrabold leading-[1.08] tracking-tight max-w-3xl">
              The AI That{' '}
              <span style={{ color: '#00FF7F' }}>Texts</span>{' '}
              For You
            </h1>
          </FadeSection>

          <FadeSection delay={160}>
            <p className="mt-6 text-lg max-w-xl leading-relaxed" style={{ color: '#888888' }}>
              Upload your screenshots. Pick your style.
              <br />
              Get 3 perfect replies instantly.
            </p>
          </FadeSection>

          <FadeSection delay={240}>
            <div className="mt-10 flex flex-col sm:flex-row items-center gap-4">
              <Link
                href="/login"
                className="rounded-full px-8 py-4 text-sm font-bold transition-all hover:brightness-110 hover:shadow-[0_0_40px_rgba(0,255,127,0.35)]"
                style={{ background: '#00FF7F', color: '#000000' }}
              >
                Start For Free
              </Link>
              <a
                href="#how-it-works"
                className="rounded-full border border-white/15 px-8 py-4 text-sm font-semibold transition-all hover:border-white/30 hover:bg-white/5"
                style={{ color: '#FFFFFF' }}
              >
                See How It Works
              </a>
            </div>
          </FadeSection>

          {/* Trust badges */}
          <FadeSection delay={320}>
            <div className="mt-12 flex flex-wrap items-center justify-center gap-x-8 gap-y-3 text-xs" style={{ color: '#888888' }}>
              {['10,000+ messages coached', '4 AI personalities', 'Works on any platform'].map((t) => (
                <span key={t} className="flex items-center gap-2">
                  <span style={{ color: '#00FF7F' }}>✦</span>
                  {t}
                </span>
              ))}
            </div>
          </FadeSection>

          {/* Chat preview mockup */}
          <FadeSection delay={400} className="mt-20 w-full max-w-sm">
            <div className="rounded-2xl border border-white/[0.08] p-5 text-left" style={{ background: '#111118' }}>
              <div className="flex items-center gap-2 mb-4">
                <div className="h-2 w-2 rounded-full" style={{ background: '#00FF7F' }} />
                <span className="text-xs" style={{ color: '#888888' }}>Sofia · Instagram</span>
              </div>
              {/* Her message */}
              <div className="flex justify-start mb-3">
                <div className="rounded-2xl rounded-tl-sm px-4 py-2.5 text-sm max-w-[75%]" style={{ background: 'rgba(255,255,255,0.07)', color: '#FFFFFF' }}>
                  haha ok then prove it 😂
                </div>
              </div>
              {/* Option cards */}
              <div className="space-y-2 mt-4">
                {[
                  { label: 'A', text: "for you, i'll...but when i do, you better make me a winning bowl of ramen" },
                  { label: 'B', text: "hmm you really believe in your fighting abilities don't you?" },
                  { label: 'C', text: "don't tempt me, i'll have your pretty lil hips pinned against the wall like a painting before you know it" },
                ].map(({ label, text }) => (
                  <div key={label} className="flex items-start gap-3 rounded-xl border border-white/[0.06] px-3 py-2.5 text-xs hover:border-[#00FF7F]/30 transition-colors cursor-pointer" style={{ background: 'rgba(255,255,255,0.03)' }}>
                    <span className="mt-px shrink-0 rounded-md px-1.5 py-0.5 text-[10px] font-bold" style={{ background: 'rgba(0,255,127,0.12)', color: '#00FF7F' }}>{label}</span>
                    <span style={{ color: '#CCCCCC' }}>{text}</span>
                  </div>
                ))}
              </div>
            </div>
          </FadeSection>
        </section>

        {/* ── HOW IT WORKS ──────────────────────────────────────────────── */}
        <section id="how-it-works" className="py-28 px-6">
          <div className="mx-auto max-w-5xl">
            <FadeSection className="text-center mb-16">
              <span className="text-xs font-semibold uppercase tracking-widest" style={{ color: '#00FF7F' }}>Process</span>
              <h2 className="mt-3 text-4xl font-bold">How CharmIQ Works</h2>
            </FadeSection>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {[
                {
                  num: '01',
                  icon: <IconUpload />,
                  title: 'Upload Screenshots',
                  desc: 'Add screenshots of your conversation so CharmIQ learns how she texts.',
                  delay: 0,
                },
                {
                  num: '02',
                  icon: <IconPersona />,
                  title: 'Pick Your Avatar',
                  desc: 'Choose from Charmer, Romantic, Smooth or Freak.',
                  delay: 100,
                },
                {
                  num: '03',
                  icon: <IconReply />,
                  title: 'Get 3 Replies',
                  desc: 'Instantly receive 3 tailored responses. Pick one, copy it, send it.',
                  delay: 200,
                },
              ].map(({ num, icon, title, desc, delay }) => (
                <FadeSection key={num} delay={delay}>
                  <div className="relative rounded-2xl border border-white/[0.07] p-7 h-full transition-colors hover:border-[#00FF7F]/20" style={{ background: '#111118' }}>
                    <span className="absolute top-6 right-6 text-3xl font-black" style={{ color: 'rgba(0,255,127,0.08)' }}>{num}</span>
                    <div className="mb-4" style={{ color: '#00FF7F' }}>{icon}</div>
                    <h3 className="text-lg font-bold mb-2">{title}</h3>
                    <p className="text-sm leading-relaxed" style={{ color: '#888888' }}>{desc}</p>
                  </div>
                </FadeSection>
              ))}
            </div>
          </div>
        </section>

        {/* ── AVATARS ───────────────────────────────────────────────────── */}
        <section id="avatars" className="py-28 px-6" style={{ background: 'rgba(0,255,127,0.02)' }}>
          <div className="mx-auto max-w-5xl">
            <FadeSection className="text-center mb-16">
              <span className="text-xs font-semibold uppercase tracking-widest" style={{ color: '#00FF7F' }}>Avatars</span>
              <h2 className="mt-3 text-4xl font-bold">Choose Your Style</h2>
            </FadeSection>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-5">
              {[
                {
                  name: 'Charmer',
                  desc: 'Witty, magnetic, makes her chase',
                  emoji: '😏',
                  delay: 0,
                },
                {
                  name: 'Romantic',
                  desc: 'Deep, warm, makes her feel seen',
                  emoji: '🌹',
                  delay: 80,
                },
                {
                  name: 'Smooth',
                  desc: 'Composed, slow burn tension',
                  emoji: '🎯',
                  delay: 160,
                },
                {
                  name: 'Freak',
                  desc: 'Bold, direct, turns up the heat',
                  emoji: '🔥',
                  delay: 240,
                },
              ].map(({ name, desc, emoji, delay }) => (
                <FadeSection key={name} delay={delay}>
                  <div
                    className="group rounded-2xl border border-white/[0.07] p-6 text-center transition-all duration-300 hover:border-[#00FF7F]/40 hover:shadow-[0_0_30px_rgba(0,255,127,0.08)] cursor-default h-full"
                    style={{ background: '#111118' }}
                  >
                    <div className="mb-4 text-4xl">{emoji}</div>
                    <h3 className="font-bold text-base mb-2 group-hover:text-[#00FF7F] transition-colors">{name}</h3>
                    <p className="text-xs leading-relaxed" style={{ color: '#888888' }}>{desc}</p>
                  </div>
                </FadeSection>
              ))}
            </div>
          </div>
        </section>

        {/* ── SOCIAL PROOF ──────────────────────────────────────────────── */}
        <section id="testimonials" className="py-28 px-6">
          <div className="mx-auto max-w-5xl">
            <FadeSection className="text-center mb-16">
              <span className="text-xs font-semibold uppercase tracking-widest" style={{ color: '#00FF7F' }}>Testimonials</span>
              <h2 className="mt-3 text-4xl font-bold">What Users Are Saying</h2>
            </FadeSection>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {[
                {
                  name: 'Jake M',
                  age: 22,
                  text: 'I went from dry texter to getting dates within a week. The Charmer avatar is genuinely elite.',
                  delay: 0,
                },
                {
                  name: 'Tyler R',
                  age: 19,
                  text: "I used to overthink every reply for 20 minutes. Now I just open CharmIQ and I'm done in seconds.",
                  delay: 100,
                },
                {
                  name: 'Marcus B',
                  age: 25,
                  text: "The Smooth Operator is exactly what I needed. She literally told me I was the most interesting guy she had talked to.",
                  delay: 200,
                },
              ].map(({ name, age, text, delay }) => (
                <FadeSection key={name} delay={delay}>
                  <div className="rounded-2xl border border-white/[0.07] p-7 h-full flex flex-col" style={{ background: '#111118' }}>
                    <div className="flex gap-0.5 mb-5">
                      {[...Array(5)].map((_, i) => <IconStar key={i} />)}
                    </div>
                    <p className="text-sm leading-relaxed flex-1" style={{ color: '#CCCCCC' }}>
                      &ldquo;{text}&rdquo;
                    </p>
                    <div className="mt-6 flex items-center gap-3">
                      <div className="flex h-9 w-9 items-center justify-center rounded-full text-sm font-bold" style={{ background: 'rgba(0,255,127,0.12)', color: '#00FF7F' }}>
                        {name[0]}
                      </div>
                      <div>
                        <div className="text-sm font-semibold">{name}</div>
                        <div className="text-xs" style={{ color: '#888888' }}>Age {age}</div>
                      </div>
                    </div>
                  </div>
                </FadeSection>
              ))}
            </div>
          </div>
        </section>

        {/* ── PRICING ───────────────────────────────────────────────────── */}
        <section id="pricing" className="py-28 px-6" style={{ background: 'rgba(0,255,127,0.02)' }}>
          <div className="mx-auto max-w-5xl">
            <FadeSection className="text-center mb-16">
              <span className="text-xs font-semibold uppercase tracking-widest" style={{ color: '#00FF7F' }}>Pricing</span>
              <h2 className="mt-3 text-4xl font-bold">Simple Pricing</h2>
              <p className="mt-3 text-sm" style={{ color: '#888888' }}>No hidden fees. Cancel anytime.</p>
            </FadeSection>

            {/* 99p Trial — full-width banner */}
            <FadeSection delay={0} className="mb-6">
              <div className="relative overflow-hidden rounded-2xl p-[1px]" style={{ background: 'linear-gradient(135deg, #00FF7F, rgba(0,255,127,0.3))' }}>
                <div className="rounded-2xl px-8 py-7 flex flex-col sm:flex-row sm:items-center justify-between gap-6" style={{ background: '#0e1a0e' }}>
                  <div className="pointer-events-none absolute inset-0 opacity-10 blur-2xl" style={{ background: 'radial-gradient(ellipse at left, #00FF7F, transparent 60%)' }} />
                  <div className="relative">
                    <div className="flex items-center gap-3 mb-2 flex-wrap">
                      <span className="rounded-full px-3 py-1 text-[10px] font-bold uppercase tracking-widest animate-pulse" style={{ background: '#00FF7F', color: '#000' }}>
                        Limited Offer
                      </span>
                      <span className="text-xs font-semibold" style={{ color: '#00FF7F' }}>3 Days Only</span>
                    </div>
                    <h3 className="text-2xl font-extrabold text-white">Try For $0.99</h3>
                    <p className="mt-1 text-sm" style={{ color: '#aaaaaa' }}>
                      20 prompts/day · 2 avatars · Auto-renews unless cancelled
                    </p>
                  </div>
                  <div className="relative flex flex-col sm:items-end gap-4 shrink-0">
                    <div className="flex items-baseline gap-2">
                      <span className="text-4xl font-extrabold text-white">$0.99</span>
                      <span className="text-sm" style={{ color: '#888' }}>for 3 days</span>
                    </div>
                    <Link
                      href="/upgrade"
                      className="rounded-full px-8 py-3 text-sm font-bold transition-all hover:brightness-110 hover:shadow-[0_0_30px_rgba(0,255,127,0.4)] whitespace-nowrap"
                      style={{ background: '#00FF7F', color: '#000000' }}
                    >
                      Start Trial — $0.99
                    </Link>
                  </div>
                </div>
              </div>
            </FadeSection>

            {/* Bottom 3 plans */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-stretch">

              {/* Starter Pack */}
              <FadeSection delay={80}>
                <div className="relative rounded-2xl border border-white/[0.07] p-8 h-full flex flex-col" style={{ background: '#111118' }}>
                  <span className="absolute -top-3 left-6 rounded-full px-3 py-1 text-[10px] font-bold uppercase tracking-wide" style={{ background: 'rgba(0,255,127,0.15)', color: '#00FF7F', border: '1px solid rgba(0,255,127,0.3)' }}>
                    Save 40%
                  </span>
                  <div className="mb-6 mt-1">
                    <h3 className="text-lg font-bold mb-2">Starter Pack</h3>
                    <div className="flex items-baseline gap-1">
                      <span className="text-4xl font-extrabold text-white">$5.99</span>
                      <span className="text-sm" style={{ color: '#888' }}>/week</span>
                    </div>
                    <span className="mt-1 inline-block text-xs font-semibold" style={{ color: '#00FF7F' }}>$9.99 → $5.99 · Cancel anytime</span>
                  </div>
                  <ul className="space-y-3 flex-1 mb-8">
                    {['60 prompts per week', '3 avatars included', '3 character profiles', 'Cancel anytime'].map((f) => (
                      <li key={f} className="flex items-center gap-2.5 text-sm" style={{ color: '#CCCCCC' }}>
                        <IconCheck />{f}
                      </li>
                    ))}
                  </ul>
                  <Link
                    href="/upgrade"
                    className="block w-full rounded-full border border-white/15 py-3 text-center text-sm font-semibold transition-all hover:bg-white/5"
                  >
                    Get Starter Pack
                  </Link>
                </div>
              </FadeSection>

              {/* Weekly Unlimited */}
              <FadeSection delay={160}>
                <div className="rounded-2xl border border-white/[0.07] p-8 h-full flex flex-col" style={{ background: '#111118' }}>
                  <div className="mb-6">
                    <h3 className="text-lg font-bold mb-2">Weekly Unlimited</h3>
                    <div className="flex items-baseline gap-1">
                      <span className="text-4xl font-extrabold text-white">$15.99</span>
                      <span className="text-sm" style={{ color: '#888' }}>/week</span>
                    </div>
                  </div>
                  <ul className="space-y-3 flex-1 mb-8">
                    {['Unlimited prompts', 'All 4 avatars', 'Cancel anytime'].map((f) => (
                      <li key={f} className="flex items-center gap-2.5 text-sm" style={{ color: '#CCCCCC' }}>
                        <IconCheck />{f}
                      </li>
                    ))}
                  </ul>
                  <Link
                    href="/upgrade"
                    className="block w-full rounded-full border border-white/15 py-3 text-center text-sm font-semibold transition-all hover:bg-white/5"
                  >
                    Get Weekly
                  </Link>
                </div>
              </FadeSection>

              {/* Monthly Unlimited — Best Value */}
              <FadeSection delay={240}>
                <div className="relative rounded-2xl p-[1px] h-full" style={{ background: 'linear-gradient(135deg, #00FF7F 0%, rgba(0,255,127,0.2) 100%)' }}>
                  <div className="rounded-2xl p-8 h-full flex flex-col" style={{ background: '#111118' }}>
                    <div className="absolute -top-3.5 left-1/2 -translate-x-1/2">
                      <span className="rounded-full px-3 py-1 text-[10px] font-bold uppercase tracking-widest whitespace-nowrap" style={{ background: '#00FF7F', color: '#000000' }}>
                        Best Value
                      </span>
                    </div>
                    <div className="mb-6 mt-2">
                      <h3 className="text-lg font-bold mb-2">Monthly Unlimited</h3>
                      <div className="flex items-baseline gap-1">
                        <span className="text-4xl font-extrabold text-white">$29.99</span>
                        <span className="text-sm" style={{ color: '#888' }}>/month</span>
                      </div>
                      <span className="mt-1 inline-block text-xs font-semibold" style={{ color: '#00FF7F' }}>Save $34 vs weekly plan</span>
                    </div>
                    <ul className="space-y-3 flex-1 mb-8">
                      {['Unlimited prompts', 'All 4 avatars', 'Cancel anytime'].map((f) => (
                        <li key={f} className="flex items-center gap-2.5 text-sm" style={{ color: '#CCCCCC' }}>
                          <IconCheck />{f}
                        </li>
                      ))}
                    </ul>
                    <Link
                      href="/upgrade"
                      className="block w-full rounded-full py-3 text-center text-sm font-bold transition-all hover:brightness-110 hover:shadow-[0_0_30px_rgba(0,255,127,0.3)]"
                      style={{ background: '#00FF7F', color: '#000000' }}
                    >
                      Get Monthly
                    </Link>
                  </div>
                </div>
              </FadeSection>
            </div>
          </div>
        </section>

        {/* ── FINAL CTA ─────────────────────────────────────────────────── */}
        <section className="py-28 px-6">
          <div className="mx-auto max-w-3xl">
            <FadeSection>
              <div className="relative overflow-hidden rounded-3xl border border-[#00FF7F]/20 p-12 text-center" style={{ background: '#111118' }}>
                {/* Glow */}
                <div className="pointer-events-none absolute inset-0 opacity-20 blur-[80px]" style={{ background: 'radial-gradient(ellipse at center, #00FF7F 0%, transparent 70%)' }} />
                <div className="relative">
                  <h2 className="text-4xl md:text-5xl font-extrabold leading-tight mb-4">
                    Stop overthinking.<br />
                    <span style={{ color: '#00FF7F' }}>Start charming.</span>
                  </h2>
                  <p className="mb-10 text-base" style={{ color: '#888888' }}>
                    Join thousands of men using CharmIQ to have better conversations.
                  </p>
                  <Link
                    href="/login"
                    className="inline-block rounded-full px-10 py-4 text-base font-bold transition-all hover:brightness-110 hover:shadow-[0_0_50px_rgba(0,255,127,0.4)]"
                    style={{ background: '#00FF7F', color: '#000000' }}
                  >
                    Get Started Free
                  </Link>
                </div>
              </div>
            </FadeSection>
          </div>
        </section>

        {/* ── TEMPORARY: PWA install prompt (remove once store-published) ── */}
        <InstallAppButton />

        {/* ── FOOTER ────────────────────────────────────────────────────── */}
        <footer className="border-t border-white/[0.06] px-6 py-10">
          <div className="mx-auto max-w-5xl flex flex-col sm:flex-row items-center justify-between gap-6">
            <span className="text-lg font-bold" style={{ color: '#00FF7F' }}>CharmIQ</span>
            <div className="flex items-center gap-6 text-sm" style={{ color: '#888888' }}>
              <Link href="/privacy" className="hover:text-white transition-colors">Privacy Policy</Link>
              <Link href="/terms" className="hover:text-white transition-colors">Terms of Service</Link>
            </div>
            <span className="text-xs" style={{ color: '#555555' }}>
              © {new Date().getFullYear()} CharmIQ. All rights reserved.
            </span>
          </div>
        </footer>

      </div>
    </>
  );
}
