'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';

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
      {
        /* Trigger a bit before the block fully enters, so motion reads while scrolling */
        root: null,
        rootMargin: '0px 0px 8% 0px',
        threshold: 0.06,
      },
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
function IconPenLine() {
  return (
    <svg className="h-7 w-7" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 20h9" />
      <path strokeLinecap="round" strokeLinejoin="round" d="M16.5 3.5a2.121 2.121 0 013 3L7 19l-4 1 1-4L16.5 3.5z" />
    </svg>
  );
}
function IconSparkles() {
  return (
    <svg className="h-7 w-7" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M12 3v2m0 14v2m-7-7H3m18 0h-2M5.6 5.6l1.4 1.4m10 10.4 1.4 1.4M5.6 18.4l1.4-1.4M17 6.2l1.4-1.4M9 2l.88 2.64a2 2 0 001.27 1.27L15 7l-2.64.88a2 2 0 00-1.27 1.27L9 12l-.88-2.64a2 2 0 00-1.27-1.27L4 7l2.64-.88a2 2 0 001.27-1.27L9 2z"
      />
    </svg>
  );
}
function IconCheck() {
  return (
    <svg className="h-4 w-4 shrink-0 text-violet" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5" />
    </svg>
  );
}
function IconStar() {
  return (
    <svg className="h-4 w-4 text-violet" fill="currentColor" viewBox="0 0 20 20">
      <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
    </svg>
  );
}

const FAQ_ITEMS = [
  {
    q: 'How does CharmIQ work?',
    a: 'You upload screenshots of your conversation. CharmIQ reads the context, picks up her texting style, and generates 3 replies tailored to the situation. Pick one, copy it, send it.',
  },
  {
    q: 'Is my data private?',
    a: 'Yes. Screenshots are processed by AI to extract context and are not stored permanently. We never sell your data. Full details in our Privacy Policy.',
  },
  {
    q: 'Can I cancel anytime?',
    a: 'Yes — email charmiq@googlegroups.com with the subject “Cancel Subscription”. We process cancellations within 2 working days. Your access continues until the end of your current billing period. No refunds — all sales are final.',
  },
  {
    q: "What's the difference between the avatars?",
    a: 'Charmer is witty and playful. Romantic is deep and warm. Smooth is composed and slow burn. Freak is bold and direct. Each one produces completely different replies.',
  },
  {
    q: 'Does it work on any platform?',
    a: 'Yes. Works for any text-based conversation — Instagram, WhatsApp, Tinder, Snapchat, iMessage, or anything else.',
  },
] as const;

/* ═══════════════════════════════════════════════════════════════════════════
   PAGE
═══════════════════════════════════════════════════════════════════════════ */
export default function LandingPage() {
  const router = useRouter();
  const [openFaq, setOpenFaq] = useState<number | null>(null);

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
          transform: translate3d(0, 52px, 0);
          will-change: transform, opacity;
          transition: opacity 0.95s cubic-bezier(0.22, 1, 0.36, 1), transform 0.95s cubic-bezier(0.22, 1, 0.36, 1);
        }
        .fade-in-visible {
          opacity: 1;
          transform: translate3d(0, 0, 0);
          will-change: auto;
        }
        html { scroll-behavior: smooth; }
      `}</style>

      <div style={{ background: '#0A0A0F', color: '#FFFFFF', fontFamily: 'Inter, system-ui, sans-serif' }} className="min-h-screen overflow-x-hidden">

        {/* ── NAV ──────────────────────────────────────────────────────── */}
        <nav className="fixed top-0 left-0 right-0 z-50 flex items-center justify-between px-6 py-4 backdrop-blur-md border-b border-white/[0.06]" style={{ background: 'rgba(10,10,15,0.85)' }}>
          <span className="text-xl font-bold tracking-tight" style={{ color: '#7C3AED' }}>
            CharmIQ
          </span>
          <div className="hidden md:flex items-center gap-8 text-sm" style={{ color: '#888888' }}>
            <a href="#how-it-works" className="hover:text-white transition-colors">Features</a>
            <a href="#pricing" className="hover:text-white transition-colors">Pricing</a>
            <Link href="/login" className="hover:text-white transition-colors">Login</Link>
            <Link
              href="/login"
              className="rounded-full px-5 py-2 text-sm font-semibold transition-all hover:brightness-110"
              style={{ background: '#7C3AED', color: '#000000' }}
            >
              Try Now
            </Link>
          </div>
          {/* Mobile CTA */}
          <Link
            href="/login"
            className="md:hidden rounded-full px-4 py-2 text-xs font-semibold"
            style={{ background: '#7C3AED', color: '#000000' }}
          >
            Try Now
          </Link>
        </nav>

        {/* ── HERO ─────────────────────────────────────────────────────── */}
        <section className="relative overflow-hidden flex flex-col items-center justify-center text-center pt-36 pb-28 px-6">
          {/* Glow blob */}
          <div className="pointer-events-none absolute top-0 left-1/2 -translate-x-1/2 h-[500px] w-[700px] max-w-[100vw] rounded-full opacity-10 blur-[120px]" style={{ background: '#7C3AED' }} />

          <FadeSection>
            <div
              className="inline-flex items-center gap-2 rounded-full border border-white/10 px-4 py-1.5 text-xs font-semibold tracking-wide mb-8 uppercase"
              style={{ color: '#7C3AED', background: 'rgba(124,58,237,0.06)' }}
            >
              <span className="h-1.5 w-1.5 rounded-full animate-pulse" style={{ background: '#7C3AED' }} />
              The #1 texting app for men
            </div>
          </FadeSection>

          <FadeSection delay={80}>
            <h1 className="text-4xl sm:text-5xl md:text-6xl font-extrabold leading-[1.1] tracking-tight max-w-4xl uppercase">
              <span className="text-white">Stop overthinking.</span>{' '}
              <span style={{ color: '#7C3AED' }}>Start charming.</span>
            </h1>
          </FadeSection>

          <FadeSection delay={160}>
            <p className="mt-6 text-lg max-w-xl leading-relaxed" style={{ color: '#888888' }}>
              The AI that texts for you.
            </p>
          </FadeSection>

          <FadeSection delay={240}>
            <div className="mt-10 flex flex-col sm:flex-row items-center justify-center gap-4">
              <Link
                href="/upgrade?plan=trial"
                className="rounded-full px-8 py-4 text-sm font-bold transition-all hover:brightness-110 hover:shadow-[0_0_40px_rgba(124,58,237,0.35)]"
                style={{ background: '#7C3AED', color: '#000000' }}
              >
                Start Free Trial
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
            <div className="mt-12 flex max-w-2xl flex-wrap items-center justify-center gap-x-6 gap-y-3 text-left text-xs sm:text-center" style={{ color: '#888888' }}>
              {[
                '10,000+ conversations coached',
                '4 AI personalities',
                'Works on Instagram, WhatsApp, Tinder & more',
              ].map((t) => (
                <span key={t} className="flex items-center gap-2">
                  <span style={{ color: '#7C3AED' }}>✦</span>
                  {t}
                </span>
              ))}
            </div>
          </FadeSection>

          <FadeSection delay={360} className="mt-8 w-full max-w-3xl px-2">
            <p
              className="mb-3 text-center text-[10px] font-bold uppercase tracking-[0.2em]"
              style={{ color: 'rgba(107, 114, 128, 0.9)' }}
            >
              Works on
            </p>
            <div className="flex flex-wrap items-center justify-center gap-2">
              {['Instagram', 'WhatsApp', 'Tinder', 'Snapchat', 'Facebook', 'iMessage', 'Any App'].map((p) => (
                <span
                  key={p}
                  className="inline-flex rounded-full border border-white/[0.1] bg-white/[0.03] px-3 py-1.5 text-[11px]"
                  style={{ color: 'rgba(156, 163, 175, 0.95)' }}
                >
                  {p}
                </span>
              ))}
            </div>
          </FadeSection>

          {/* Chat preview mockup */}
          <FadeSection delay={400} className="mt-20 w-full max-w-sm">
            <div className="rounded-2xl border border-white/[0.08] p-5 text-left" style={{ background: '#111118' }}>
              <div className="mb-4 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <div className="h-2 w-2 rounded-full" style={{ background: '#00FF7F' }} title="Your Turn" />
                  <span className="text-xs font-semibold text-white">Your Turn</span>
                </div>
                <span className="text-xs" style={{ color: '#888888' }}>
                  Sofia · Instagram
                </span>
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
                  <div key={label} className="flex items-start gap-3 rounded-xl border border-white/[0.06] px-3 py-2.5 text-xs hover:border-[#7C3AED]/30 transition-colors cursor-pointer" style={{ background: 'rgba(255,255,255,0.03)' }}>
                    <span className="mt-px shrink-0 rounded-md px-1.5 py-0.5 text-[10px] font-bold" style={{ background: 'rgba(124,58,237,0.12)', color: '#7C3AED' }}>{label}</span>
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
              <span className="text-xs font-semibold uppercase tracking-widest" style={{ color: '#7C3AED' }}>Features</span>
              <h2 className="mt-3 text-3xl sm:text-4xl font-bold uppercase leading-tight max-w-3xl mx-auto">
                <span className="text-white">Stop struggling.</span>{' '}
                <span style={{ color: '#7C3AED' }}>Start connecting.</span>
              </h2>
            </FadeSection>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {(
                [
                  {
                    num: '01',
                    icon: <IconUpload />,
                    title: 'UPLOAD SCREENSHOTS',
                    desc: 'Add screenshots of your conversation so CharmIQ learns how she texts.',
                    delay: 0,
                  },
                  {
                    num: '02',
                    icon: <IconPersona />,
                    title: 'PICK YOUR AVATAR',
                    desc: 'Choose from Charmer, Romantic, Smooth or Freak.',
                    delay: 100,
                  },
                  {
                    num: '03',
                    icon: <IconReply />,
                    title: 'GET 3 REPLIES',
                    desc: 'Instantly receive 3 tailored responses. Pick one, copy it, send it.',
                    delay: 200,
                  },
                  {
                    num: '04',
                    icon: <IconPenLine />,
                    title: 'RIZZ PARAPHRASER',
                    desc: 'Stop sounding boring. Type what you want to say, pick your avatar, and get it rewritten so it actually lands.',
                    delay: 300,
                    cta: { href: '/tools/paraphrase', label: 'Try now' },
                  },
                  {
                    num: '05',
                    icon: <IconSparkles />,
                    title: 'AI PERSONALISED PICKUP LINES',
                    desc: 'Stop using generic lines. Upload her profile and get 3 openers written specifically for her that make her actually respond.',
                    delay: 400,
                    badge: 'NEW',
                    cta: { href: '/tools/pickup', label: 'Generate Lines' },
                  },
                ]
              ).map(({ num, icon, title, desc, delay, cta, badge }) => (
                <FadeSection key={num} delay={delay}>
                  <div className="relative flex h-full flex-col rounded-2xl border border-white/[0.07] p-7 transition-colors hover:border-[#7C3AED]/20" style={{ background: '#111118' }}>
                    {badge && (
                      <span
                        className="absolute left-5 top-5 rounded px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider"
                        style={{ background: '#7C3AED', color: '#000000' }}
                      >
                        {badge}
                      </span>
                    )}
                    <span className="absolute right-6 top-6 text-3xl font-black" style={{ color: 'rgba(124,58,237,0.08)' }}>{num}</span>
                    <div className={`mb-4 ${badge ? 'mt-6' : ''}`} style={{ color: '#7C3AED' }}>{icon}</div>
                    <h3 className="text-lg font-bold mb-2 uppercase">{title}</h3>
                    <p className={`text-sm leading-relaxed ${cta ? 'flex-1' : ''}`} style={{ color: '#888888' }}>{desc}</p>
                    {cta && (
                      <Link
                        href={cta.href}
                        className="mt-5 block w-full rounded-full py-2.5 text-center text-xs font-bold transition-all hover:brightness-110 hover:shadow-[0_0_20px_rgba(124,58,237,0.35)]"
                        style={{ background: '#7C3AED', color: '#000000' }}
                      >
                        {cta.label}
                      </Link>
                    )}
                  </div>
                </FadeSection>
              ))}
            </div>
          </div>
        </section>

        {/* ── AVATARS ───────────────────────────────────────────────────── */}
        <section id="avatars" className="py-28 px-6" style={{ background: 'rgba(124,58,237,0.02)' }}>
          <div className="mx-auto max-w-5xl">
            <FadeSection className="text-center mb-16">
              <span className="text-xs font-semibold uppercase tracking-widest" style={{ color: '#7C3AED' }}>Avatars</span>
              <h2 className="mt-3 text-4xl font-bold uppercase">Choose Your Style</h2>
            </FadeSection>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-5">
              {[
                {
                  name: 'CHARMER',
                  desc: 'Witty, magnetic, makes her chase',
                  emoji: '😏',
                  delay: 0,
                },
                {
                  name: 'ROMANTIC',
                  desc: 'Deep, warm, makes her feel seen',
                  emoji: '🌹',
                  delay: 80,
                },
                {
                  name: 'SMOOTH',
                  desc: 'Composed, slow burn tension',
                  emoji: '🎯',
                  delay: 160,
                },
                {
                  name: 'FREAK',
                  desc: 'Bold, direct, turns up the heat',
                  emoji: '🔥',
                  delay: 240,
                },
              ].map(({ name, desc, emoji, delay }) => (
                <FadeSection key={name} delay={delay}>
                  <div
                    className="group rounded-2xl border border-white/[0.07] p-6 text-center transition-all duration-300 hover:border-[#7C3AED]/40 hover:shadow-[0_0_30px_rgba(124,58,237,0.08)] cursor-default h-full"
                    style={{ background: '#111118' }}
                  >
                    <div className="mb-4 text-4xl">{emoji}</div>
                    <h3 className="font-bold text-base mb-2 uppercase group-hover:text-[#7C3AED] transition-colors">{name}</h3>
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
              <span className="text-xs font-semibold uppercase tracking-widest" style={{ color: '#7C3AED' }}>Testimonials</span>
              <h2 className="mt-3 text-4xl font-bold uppercase">What Users Are Saying</h2>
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
                      <div className="flex h-9 w-9 items-center justify-center rounded-full text-sm font-bold" style={{ background: 'rgba(124,58,237,0.12)', color: '#7C3AED' }}>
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
        <section id="pricing" className="py-28 px-6" style={{ background: 'rgba(124,58,237,0.02)' }}>
          <div className="mx-auto max-w-5xl">
            <FadeSection className="text-center mb-16">
              <span className="text-xs font-semibold uppercase tracking-widest" style={{ color: '#7C3AED' }}>Pricing</span>
              <h2 className="mt-3 text-4xl font-bold uppercase">Simple Pricing</h2>
              <p className="mt-3 text-sm" style={{ color: '#888888' }}>No hidden fees. Cancel via email anytime.</p>
            </FadeSection>

            {/* 3-day free trial — full-width banner */}
            <FadeSection delay={0} className="mb-6">
              <div className="relative overflow-hidden rounded-2xl p-[1px]" style={{ background: 'linear-gradient(135deg, #7C3AED, rgba(124,58,237,0.3))' }}>
                <div className="rounded-2xl px-8 py-7 flex flex-col sm:flex-row sm:items-center justify-between gap-6" style={{ background: '#1a1025' }}>
                  <div className="pointer-events-none absolute inset-0 opacity-10 blur-2xl" style={{ background: 'radial-gradient(ellipse at left, #7C3AED, transparent 60%)' }} />
                  <div className="relative">
                    <div className="flex items-center gap-3 mb-2 flex-wrap">
                      <span className="rounded-full px-3 py-1 text-[10px] font-bold uppercase tracking-widest animate-pulse" style={{ background: '#7C3AED', color: '#000' }}>
                        Limited Offer
                      </span>
                      <span className="text-xs font-semibold" style={{ color: '#7C3AED' }}>3 Days Only</span>
                    </div>
                    <h3 className="text-2xl font-extrabold text-white uppercase">3-Day Free Trial</h3>
                    <p className="mt-1 text-sm" style={{ color: '#aaaaaa' }}>
                      Then £5.99/week. Card required. Cancel via email anytime before day 4.
                    </p>
                  </div>
                  <div className="relative flex flex-col sm:items-end gap-4 shrink-0">
                    <div className="flex items-baseline gap-2">
                      <span className="text-4xl font-extrabold text-white">£0.00</span>
                      <span className="text-sm" style={{ color: '#888' }}>for 3 days</span>
                    </div>
                    <Link
                      href="/upgrade?plan=trial"
                      className="rounded-full px-8 py-3 text-sm font-bold transition-all hover:brightness-110 hover:shadow-[0_0_30px_rgba(124,58,237,0.4)] whitespace-nowrap"
                      style={{ background: '#7C3AED', color: '#000000' }}
                    >
                      Start Free Trial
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
                  <span className="absolute -top-3 left-6 rounded-full px-3 py-1 text-[10px] font-bold uppercase tracking-wide" style={{ background: 'rgba(124,58,237,0.15)', color: '#7C3AED', border: '1px solid rgba(124,58,237,0.3)' }}>
                    Save 40%
                  </span>
                  <div className="mb-6 mt-1">
                    <h3 className="text-lg font-bold mb-2 uppercase">Starter Pack</h3>
                    <div className="flex items-baseline gap-1">
                      <span className="text-4xl font-extrabold text-white">$5.99</span>
                      <span className="text-sm" style={{ color: '#888' }}>/week</span>
                    </div>
                    <span className="mt-1 inline-block text-xs font-semibold" style={{ color: '#7C3AED' }}>$9.99 → $5.99 · Cancel via email anytime</span>
                  </div>
                  <ul className="space-y-3 flex-1 mb-8">
                    {['60 prompts per week', '4 avatars included', '3 character profiles', 'Cancel via email anytime'].map((f) => (
                      <li key={f} className="flex items-center gap-2.5 text-sm" style={{ color: '#CCCCCC' }}>
                        <IconCheck />{f}
                      </li>
                    ))}
                  </ul>
                  <Link
                    href="/upgrade?plan=starter"
                    className="block w-full rounded-full border border-white/15 py-3 text-center text-sm font-semibold transition-all hover:bg-white/5"
                  >
                    Get Starter Pack — $5.99/week
                  </Link>
                </div>
              </FadeSection>

              {/* Weekly Pro */}
              <FadeSection delay={160}>
                <div className="rounded-2xl border border-white/[0.07] p-8 h-full flex flex-col" style={{ background: '#111118' }}>
                  <div className="mb-6">
                    <h3 className="text-lg font-bold mb-2 uppercase">Weekly Pro</h3>
                    <div className="flex items-baseline gap-1">
                      <span className="text-4xl font-extrabold text-white">$15.99</span>
                      <span className="text-sm" style={{ color: '#888' }}>/week</span>
                    </div>
                  </div>
                  <ul className="space-y-3 flex-1 mb-8">
                    {['300 prompts per week', 'All 4 avatars', '12 character profiles', 'Cancel via email anytime'].map((f) => (
                      <li key={f} className="flex items-center gap-2.5 text-sm" style={{ color: '#CCCCCC' }}>
                        <IconCheck />{f}
                      </li>
                    ))}
                  </ul>
                  <Link
                    href="/upgrade?plan=pro"
                    className="block w-full rounded-full border border-white/15 py-3 text-center text-sm font-semibold transition-all hover:bg-white/5"
                  >
                    Get Weekly Pro — $15.99/week
                  </Link>
                </div>
              </FadeSection>

              {/* Monthly Unlimited — Best Value */}
              <FadeSection delay={240}>
                <div className="relative rounded-2xl p-[1px] h-full" style={{ background: 'linear-gradient(135deg, #7C3AED 0%, rgba(124,58,237,0.2) 100%)' }}>
                  <div className="rounded-2xl p-8 h-full flex flex-col" style={{ background: '#111118' }}>
                    <div className="absolute -top-3.5 left-1/2 -translate-x-1/2">
                      <span className="rounded-full px-3 py-1 text-[10px] font-bold uppercase tracking-widest whitespace-nowrap" style={{ background: '#7C3AED', color: '#000000' }}>
                        Best Value
                      </span>
                    </div>
                    <div className="mb-6 mt-2">
                      <h3 className="text-lg font-bold mb-2 uppercase">Monthly Unlimited</h3>
                      <div className="flex items-baseline gap-1">
                        <span className="text-4xl font-extrabold text-white">$29.99</span>
                        <span className="text-sm" style={{ color: '#888' }}>/month</span>
                      </div>
                      <span className="mt-1 inline-block text-xs font-semibold" style={{ color: '#7C3AED' }}>Save $34 vs weekly plan</span>
                    </div>
                    <ul className="space-y-3 flex-1 mb-8">
                      {['Unlimited prompts', 'All four avatars + latest model updates', 'Cancel via email anytime'].map((f) => (
                        <li key={f} className="flex items-center gap-2.5 text-sm" style={{ color: '#CCCCCC' }}>
                          <IconCheck />{f}
                        </li>
                      ))}
                    </ul>
                    <Link
                      href="/upgrade?plan=elite"
                      className="block w-full rounded-full py-3 text-center text-sm font-bold transition-all hover:brightness-110 hover:shadow-[0_0_30px_rgba(124,58,237,0.3)]"
                      style={{ background: '#7C3AED', color: '#000000' }}
                    >
                      Get Monthly — $29.99/mo
                    </Link>
                  </div>
                </div>
              </FadeSection>
            </div>
          </div>
        </section>

        {/* ── FAQ ───────────────────────────────────────────────────────── */}
        <section id="faq" className="py-28 px-6">
          <div className="mx-auto max-w-2xl">
            <FadeSection className="mb-12 text-center">
              <h2 className="text-3xl font-bold uppercase tracking-tight text-white sm:text-4xl">
                Frequently asked questions
              </h2>
            </FadeSection>
            <div className="space-y-3">
              {FAQ_ITEMS.map((item, i) => {
                const open = openFaq === i;
                return (
                  <FadeSection key={item.q} delay={i * 50}>
                    <div
                      className="overflow-hidden rounded-2xl border border-white/[0.08] bg-[#111118] transition-[border-color] duration-200"
                      style={{
                        borderLeftWidth: 4,
                        borderLeftColor: open ? '#7C3AED' : 'rgba(255,255,255,0.06)',
                      }}
                    >
                      <button
                        type="button"
                        className="flex w-full items-center justify-between gap-4 p-5 text-left"
                        onClick={() => setOpenFaq(open ? null : i)}
                        aria-expanded={open}
                        aria-controls={`faq-panel-${i}`}
                        id={`faq-trigger-${i}`}
                      >
                        <span className="text-sm font-semibold text-white sm:text-base">{item.q}</span>
                        <span className="shrink-0 text-lg font-light leading-none" style={{ color: '#7C3AED' }}>
                          {open ? '−' : '+'}
                        </span>
                      </button>
                      {open && (
                        <div
                          className="border-t border-white/[0.06] px-5 pb-5"
                          id={`faq-panel-${i}`}
                          role="region"
                          aria-labelledby={`faq-trigger-${i}`}
                        >
                          <div className="pt-4 text-sm leading-relaxed" style={{ color: '#9CA3AF' }}>
                            {i === 1 ? (
                              <>
                                Yes. Screenshots are processed by AI to extract context and are not stored permanently.
                                We never sell your data. Full details in our{' '}
                                <Link href="/privacy" className="font-medium text-violet hover:underline" style={{ color: '#7C3AED' }}>
                                  Privacy Policy
                                </Link>
                                .
                              </>
                            ) : (
                              item.a
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  </FadeSection>
                );
              })}
            </div>
          </div>
        </section>

        {/* ── FINAL CTA ─────────────────────────────────────────────────── */}
        <section className="py-28 px-6">
          <div className="mx-auto max-w-3xl">
            <FadeSection>
              <div className="relative overflow-hidden rounded-3xl border border-[#7C3AED]/20 p-12 text-center" style={{ background: '#111118' }}>
                {/* Glow */}
                <div className="pointer-events-none absolute inset-0 opacity-20 blur-[80px]" style={{ background: 'radial-gradient(ellipse at center, #7C3AED 0%, transparent 70%)' }} />
                <div className="relative">
                  <h2 className="text-4xl md:text-5xl font-extrabold leading-tight mb-4 uppercase">
                    <span className="text-white">Stop guessing.</span>{' '}
                    <span style={{ color: '#7C3AED' }}>Start winning.</span>
                  </h2>
                  <p className="mb-10 text-base max-w-lg mx-auto" style={{ color: '#888888' }}>
                    Join the guys who let CharmIQ do the hard part.
                  </p>
                  <Link
                    href="/upgrade?plan=trial"
                    className="inline-block rounded-full px-10 py-4 text-base font-bold transition-all hover:brightness-110 hover:shadow-[0_0_50px_rgba(124,58,237,0.4)]"
                    style={{ background: '#7C3AED', color: '#000000' }}
                  >
                    Start Free Trial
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
            <span className="text-lg font-bold" style={{ color: '#7C3AED' }}>CharmIQ</span>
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
