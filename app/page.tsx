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
    <svg className="h-4 w-4 shrink-0 text-[var(--accent)]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5" />
    </svg>
  );
}
function IconStar() {
  return (
    <svg className="h-4 w-4 text-[var(--accent)]" fill="currentColor" viewBox="0 0 20 20">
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
    a: 'Yes — cancel anytime in Settings. Your access continues until the end of your current billing period. No refunds — all sales are final.',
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
      <style>{`
        :root {
          --bg: #050508;
          --card: #0D0D14;
          --border: rgba(124,58,237,0.12);
          --accent: #7C3AED;
          --accent-light: #A855F7;
          --text: #F8F8FF;
          --subtext: #71717A;
          --glow: rgba(124,58,237,0.25);
        }

        @keyframes glowPulse {
          0%, 100% { box-shadow: 0 0 40px rgba(124,58,237,0.5); }
          50% { box-shadow: 0 0 60px rgba(124,58,237,0.7); }
        }

        @keyframes orbit {
          from { transform: rotate(0deg) translateX(140px) rotate(0deg); }
          to { transform: rotate(360deg) translateX(140px) rotate(-360deg); }
        }

        @keyframes float {
          0%, 100% { transform: translateY(0px); }
          50% { transform: translateY(-12px); }
        }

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

        .gradient-text {
          background: linear-gradient(135deg, #A855F7 0%, #7C3AED 50%, #6D28D9 100%);
          -webkit-background-clip: text;
          -webkit-text-fill-color: transparent;
          background-clip: text;
        }

        html { scroll-behavior: smooth; }
      `}</style>

      <div style={{ 
        background: 'var(--bg)',
        color: 'var(--text)',
        fontFamily: 'Inter, system-ui, sans-serif',
        position: 'relative',
        backgroundImage: `
          linear-gradient(rgba(124,58,237,0.03) 1px, transparent 1px),
          linear-gradient(90deg, rgba(124,58,237,0.03) 1px, transparent 1px)
        `,
        backgroundSize: '60px 60px',
        maskImage: 'radial-gradient(ellipse at top, black 0%, transparent 70%)',
      }} className="min-h-screen overflow-x-hidden">

        {/* AMBIENT BACKGROUND EFFECTS */}
        <div style={{
          position: 'fixed',
          top: '-200px',
          left: '50%',
          transform: 'translateX(-50%)',
          width: '800px',
          height: '800px',
          background: 'radial-gradient(circle, rgba(124,58,237,0.15) 0%, transparent 70%)',
          filter: 'blur(80px)',
          pointerEvents: 'none',
          zIndex: 0,
        }} />

        <div style={{
          position: 'fixed',
          bottom: '-200px',
          left: '50%',
          transform: 'translateX(-50%)',
          width: '800px',
          height: '800px',
          background: 'radial-gradient(circle, rgba(168,85,247,0.12) 0%, transparent 70%)',
          filter: 'blur(80px)',
          pointerEvents: 'none',
          zIndex: 0,
        }} />

        {/* NAV */}
        <nav style={{
          position: 'sticky',
          top: 0,
          zIndex: 50,
          backdropFilter: 'blur(12px)',
          background: 'rgba(5,5,8,0.85)',
          borderBottom: '1px solid rgba(124,58,237,0.1)',
        }} className="py-4 px-6 flex items-center justify-between">
          <span className="text-xl font-bold text-white">CharmIQ</span>
          <div className="hidden md:flex items-center gap-8 text-sm">
            <a href="#how-it-works" className="text-white/60 hover:text-white transition-colors">Features</a>
            <a href="#pricing" className="text-white/60 hover:text-white transition-colors">Pricing</a>
            <Link href="/login" className="text-white/60 hover:text-white transition-colors">Login</Link>
            <Link
              href="/onboarding"
              style={{ background: '#7C3AED' }}
              className="rounded-full px-5 py-2 text-sm font-semibold text-white hover:brightness-110 transition"
            >
              Try Now
            </Link>
          </div>
          <Link
            href="/onboarding"
            style={{ background: '#7C3AED' }}
            className="md:hidden rounded-full px-4 py-2 text-xs font-semibold text-white"
          >
            Try Now
          </Link>
        </nav>

        {/* HERO */}
        <section className="relative flex flex-col items-center justify-center text-center pt-32 pb-24 px-6" style={{ zIndex: 1 }}>
          <FadeSection>
            <div
              className="inline-flex items-center gap-2 rounded-full border px-4 py-1.5 text-xs font-semibold mb-8"
              style={{ 
                borderColor: 'rgba(124,58,237,0.3)',
                background: 'rgba(124,58,237,0.1)',
                color: '#A855F7'
              }}
            >
              <span className="h-1.5 w-1.5 rounded-full bg-[var(--accent-light)] animate-pulse" />
              AI-Powered Texting Coach
            </div>
          </FadeSection>

          <FadeSection delay={80}>
            <h1 style={{
              fontSize: 'clamp(3rem, 8vw, 5.5rem)',
              fontWeight: 900,
              lineHeight: 1.0,
              letterSpacing: '-0.03em',
            }} className="max-w-5xl uppercase">
              <span className="text-white">STOP OVERTHINKING.</span>
              <br />
              <span className="gradient-text">START CHARMING.</span>
            </h1>
          </FadeSection>

          <FadeSection delay={160}>
            <p className="mt-6 text-lg text-white/50 max-w-lg mx-auto">
              The AI that texts for you.
            </p>
          </FadeSection>

          <FadeSection delay={240}>
            <div className="mt-10 flex flex-col sm:flex-row items-center justify-center gap-4">
              <Link
                href="/onboarding"
                className="rounded-full px-8 py-4 text-base font-bold text-white transition-all hover:brightness-110"
                style={{ 
                  background: '#7C3AED',
                  animation: 'glowPulse 2s infinite'
                }}
              >
                Start Trial — $0.99
              </Link>
              <a
                href="#how-it-works"
                className="rounded-full border px-8 py-4 text-base font-semibold text-white/70 transition-all hover:border-white/40 hover:text-white"
                style={{ borderColor: 'rgba(255,255,255,0.2)' }}
              >
                See How It Works
              </a>
            </div>
          </FadeSection>

          {/* STATS CARDS */}
          <FadeSection delay={320} className="mt-16 grid grid-cols-1 sm:grid-cols-3 gap-4 w-full max-w-2xl">
            {[
              { number: '10K+', label: 'Conversations coached' },
              { number: '4', label: 'AI personalities' },
              { number: '30+', label: 'Countries' },
            ].map((stat, i) => (
              <div
                key={i}
                className="rounded-2xl border px-6 py-4"
                style={{ 
                  background: 'rgba(255,255,255,0.03)',
                  borderColor: 'rgba(255,255,255,0.1)'
                }}
              >
                <div className="text-2xl font-bold text-white">{stat.number}</div>
                <div className="text-xs text-white/40 mt-1">{stat.label}</div>
              </div>
            ))}
          </FadeSection>

          {/* ORBITAL AVATAR ANIMATION */}
          <FadeSection delay={400} className="mt-20">
            <div className="relative mx-auto" style={{ height: '400px', width: '400px', maxWidth: '90vw', maxHeight: '90vw' }}>
            {/* Center hub */}
            <div 
              className="absolute top-1/2 left-1/2 rounded-full border flex flex-col items-center justify-center"
              style={{
                width: '120px',
                height: '120px',
                transform: 'translate(-50%, -50%)',
                background: 'linear-gradient(135deg, rgba(124,58,237,0.3), rgba(109,40,217,0.3))',
                borderColor: 'rgba(124,58,237,0.3)',
                boxShadow: '0 0 60px rgba(124,58,237,0.4)',
              }}
            >
              <div className="text-sm font-bold text-white">CharmIQ</div>
              <div className="text-[10px] text-white/50">AI Coach</div>
            </div>

            {/* Orbiting avatars */}
            {[
              { name: 'Charmer', emoji: '😏', delay: '0s' },
              { name: 'Romantic', emoji: '🌹', delay: '2s' },
              { name: 'Smooth', emoji: '🎯', delay: '4s' },
              { name: 'Freak', emoji: '🔥', delay: '6s' },
            ].map((avatar, i) => (
              <div
                key={i}
                className="absolute top-1/2 left-1/2"
                style={{
                  animation: `orbit 20s linear infinite`,
                  animationDelay: avatar.delay,
                }}
              >
                <div 
                  className="flex flex-col items-center gap-1 rounded-xl border px-4 py-2"
                  style={{
                    background: 'rgba(13,13,20,0.9)',
                    borderColor: 'rgba(124,58,237,0.2)',
                    backdropFilter: 'blur(8px)',
                  }}
                >
                  <div className="text-2xl">{avatar.emoji}</div>
                  <div className="text-[9px] font-semibold text-white/70 whitespace-nowrap">{avatar.name}</div>
                </div>
              </div>
            ))}
            </div>
          </FadeSection>

          {/* Chat preview mockup */}
          <FadeSection delay={500} className="mt-20 w-full max-w-sm">
            <div className="rounded-2xl border p-5 text-left" style={{ background: 'var(--card)', borderColor: 'var(--border)' }}>
              <div className="mb-4 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <div className="h-2 w-2 rounded-full bg-[#00FF7F]" />
                  <span className="text-xs font-semibold text-white">Your Turn</span>
                </div>
                <span className="text-xs text-white/50">Sofia · Instagram</span>
              </div>
              <div className="flex justify-start mb-3">
                <div className="rounded-2xl rounded-tl-sm px-4 py-2.5 text-sm max-w-[75%]" style={{ background: 'rgba(255,255,255,0.07)', color: '#FFFFFF' }}>
                  haha ok then prove it 😂
                </div>
              </div>
              <div className="space-y-2 mt-4">
                {[
                  { label: 'A', text: "for you, i'll...but when i do, you better make me a winning bowl of ramen" },
                  { label: 'B', text: "hmm you really believe in your fighting abilities don't you?" },
                  { label: 'C', text: "don't tempt me, i'll have your pretty lil hips pinned against the wall like a painting before you know it" },
                ].map(({ label, text }) => (
                  <div key={label} className="flex items-start gap-3 rounded-xl border px-3 py-2.5 text-xs hover:border-[var(--accent)]/30 transition-colors cursor-pointer" style={{ background: 'rgba(255,255,255,0.03)', borderColor: 'rgba(255,255,255,0.06)' }}>
                    <span className="mt-px shrink-0 rounded-md px-1.5 py-0.5 text-[10px] font-bold" style={{ background: 'rgba(124,58,237,0.12)', color: 'var(--accent)' }}>{label}</span>
                    <span className="text-white/80">{text}</span>
                  </div>
                ))}
              </div>
            </div>
          </FadeSection>
        </section>

        {/* HOW IT WORKS */}
        <section id="how-it-works" className="py-28 px-6" style={{ zIndex: 1, position: 'relative' }}>
          <div className="mx-auto max-w-6xl">
            <FadeSection className="text-center mb-16">
              <span className="text-xs font-semibold uppercase tracking-widest" style={{ color: 'var(--accent)' }}>Features</span>
              <h2 className="mt-3 text-4xl sm:text-5xl font-black uppercase leading-tight max-w-3xl mx-auto">
                <span className="text-white">STOP STRUGGLING.</span>{' '}
                <span className="gradient-text">START CONNECTING.</span>
              </h2>
            </FadeSection>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {[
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
                  cta: { href: '/onboarding', label: 'Try now' },
                },
                {
                  num: '05',
                  icon: <IconSparkles />,
                  title: 'AI PERSONALISED PICKUP LINES',
                  desc: 'Stop using generic lines. Upload her profile and get 3 openers written specifically for her that make her actually respond.',
                  delay: 400,
                  badge: 'NEW',
                  cta: { href: '/onboarding', label: 'Generate Lines' },
                },
              ].map(({ num, icon, title, desc, delay, cta, badge }) => (
                <FadeSection key={num} delay={delay}>
                  <div className="relative flex h-full flex-col rounded-2xl border p-7 transition-all hover:border-[var(--accent)]/40 hover:shadow-[0_0_40px_var(--glow)]" style={{ background: 'var(--card)', borderColor: 'var(--border)' }}>
                    {badge && (
                      <span
                        className="absolute left-5 top-5 rounded px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider text-black"
                        style={{ background: 'var(--accent)' }}
                      >
                        {badge}
                      </span>
                    )}
                    <span className="absolute right-6 top-6 text-3xl font-black" style={{ color: 'rgba(124,58,237,0.08)' }}>{num}</span>
                    <div className={`mb-4 ${badge ? 'mt-6' : ''}`} style={{ color: 'var(--accent)' }}>{icon}</div>
                    <h3 className="text-lg font-bold mb-2 uppercase text-white">{title}</h3>
                    <p className={`text-sm leading-relaxed text-white/60 ${cta ? 'flex-1' : ''}`}>{desc}</p>
                    {cta && (
                      <Link
                        href={cta.href}
                        className="mt-5 block w-full rounded-full py-2.5 text-center text-xs font-bold text-white transition-all hover:brightness-110"
                        style={{ 
                          background: 'var(--accent)',
                          boxShadow: '0 0 20px var(--glow)'
                        }}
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

        {/* AVATARS */}
        <section id="avatars" className="py-28 px-6" style={{ zIndex: 1, position: 'relative', background: 'rgba(124,58,237,0.02)' }}>
          <div className="mx-auto max-w-6xl">
            <FadeSection className="text-center mb-16">
              <span className="text-xs font-semibold uppercase tracking-widest" style={{ color: 'var(--accent)' }}>Avatars</span>
              <h2 className="mt-3 text-4xl sm:text-5xl font-black uppercase text-white">CHOOSE YOUR STYLE</h2>
            </FadeSection>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-5">
              {[
                { name: 'CHARMER', desc: 'Witty, magnetic, makes her chase', emoji: '😏', delay: 0 },
                { name: 'ROMANTIC', desc: 'Deep, warm, makes her feel seen', emoji: '🌹', delay: 80 },
                { name: 'SMOOTH', desc: 'Composed, slow burn tension', emoji: '🎯', delay: 160 },
                { name: 'FREAK', desc: 'Bold, direct, turns up the heat', emoji: '🔥', delay: 240 },
              ].map(({ name, desc, emoji, delay }) => (
                <FadeSection key={name} delay={delay}>
                  <div
                    className="group rounded-2xl border p-6 text-center transition-all duration-300 hover:border-[var(--accent)]/40 hover:shadow-[0_0_40px_var(--glow)] cursor-default h-full"
                    style={{ background: 'var(--card)', borderColor: 'var(--border)' }}
                  >
                    <div className="mb-4 text-5xl" style={{ animation: 'float 3s ease-in-out infinite' }}>{emoji}</div>
                    <h3 className="font-bold text-base mb-2 uppercase text-white group-hover:text-[var(--accent)] transition-colors">{name}</h3>
                    <p className="text-xs leading-relaxed text-white/60">{desc}</p>
                  </div>
                </FadeSection>
              ))}
            </div>
          </div>
        </section>

        {/* TESTIMONIALS */}
        <section id="testimonials" className="py-28 px-6" style={{ zIndex: 1, position: 'relative' }}>
          <div className="mx-auto max-w-6xl">
            <FadeSection className="text-center mb-16">
              <span className="text-xs font-semibold uppercase tracking-widest" style={{ color: 'var(--accent)' }}>Testimonials</span>
              <h2 className="mt-3 text-4xl sm:text-5xl font-black uppercase text-white">WHAT USERS ARE SAYING</h2>
            </FadeSection>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {[
                { name: 'Jake M', age: 22, text: 'I went from dry texter to getting dates within a week. The Charmer avatar is genuinely elite.', delay: 0 },
                { name: 'Tyler R', age: 19, text: "I used to overthink every reply for 20 minutes. Now I just open CharmIQ and I'm done in seconds.", delay: 100 },
                { name: 'Marcus B', age: 25, text: "The Smooth Operator is exactly what I needed. She literally told me I was the most interesting guy she had talked to.", delay: 200 },
              ].map(({ name, age, text, delay }) => (
                <FadeSection key={name} delay={delay}>
                  <div className="rounded-2xl border p-7 h-full flex flex-col" style={{ background: 'var(--card)', borderColor: 'var(--border)' }}>
                    <div className="flex gap-0.5 mb-5">
                      {[...Array(5)].map((_, i) => <IconStar key={i} />)}
                    </div>
                    <p className="text-sm leading-relaxed flex-1 text-white/80">
                      &ldquo;{text}&rdquo;
                    </p>
                    <div className="mt-6 flex items-center gap-3">
                      <div className="flex h-9 w-9 items-center justify-center rounded-full text-sm font-bold text-white" style={{ background: 'rgba(124,58,237,0.2)' }}>
                        {name[0]}
                      </div>
                      <div>
                        <div className="text-sm font-semibold text-white">{name}</div>
                        <div className="text-xs text-white/40">Age {age}</div>
                      </div>
                    </div>
                  </div>
                </FadeSection>
              ))}
            </div>
          </div>
        </section>

        {/* PRICING */}
        <section id="pricing" className="py-28 px-6" style={{ zIndex: 1, position: 'relative', background: 'rgba(124,58,237,0.02)' }}>
          <div className="mx-auto max-w-6xl">
            <FadeSection className="text-center mb-16">
              <span className="text-xs font-semibold uppercase tracking-widest" style={{ color: 'var(--accent)' }}>Pricing</span>
              <h2 className="mt-3 text-4xl sm:text-5xl font-black uppercase text-white">SIMPLE PRICING</h2>
              <p className="mt-3 text-sm text-white/50">No hidden fees. Cancel anytime.</p>
            </FadeSection>

            {/* 3-day trial */}
            <FadeSection delay={0} className="mb-6">
              <div className="relative overflow-hidden rounded-2xl p-[1px]" style={{ background: 'linear-gradient(135deg, var(--accent), rgba(124,58,237,0.3))' }}>
                <div className="rounded-2xl px-8 py-7 flex flex-col sm:flex-row sm:items-center justify-between gap-6" style={{ background: '#1a1025' }}>
                  <div className="pointer-events-none absolute inset-0 opacity-10 blur-2xl" style={{ background: 'radial-gradient(ellipse at left, var(--accent), transparent 60%)' }} />
                  <div className="relative">
                    <div className="flex items-center gap-3 mb-2 flex-wrap">
                      <span className="rounded-full px-3 py-1 text-[10px] font-bold uppercase tracking-widest animate-pulse text-black" style={{ background: 'var(--accent)' }}>
                        Limited Offer
                      </span>
                      <span className="text-xs font-semibold" style={{ color: 'var(--accent)' }}>3 Days Only</span>
                    </div>
                    <h3 className="text-2xl font-extrabold text-white uppercase">3-Day Trial</h3>
                    <p className="mt-1 text-sm text-white/60">Then $5.99/week. Cancel anytime.</p>
                  </div>
                  <div className="relative flex flex-col sm:items-end gap-4 shrink-0">
                    <div className="flex items-baseline gap-2">
                      <span className="text-4xl font-extrabold text-white">$0.99</span>
                      <span className="text-sm text-white/50">one-time</span>
                    </div>
                    <Link
                      href="/onboarding"
                      className="rounded-full px-8 py-3 text-sm font-bold text-white transition-all hover:brightness-110 whitespace-nowrap"
                      style={{ 
                        background: 'var(--accent)',
                        boxShadow: '0 0 30px var(--glow)'
                      }}
                    >
                      Start Trial
                    </Link>
                  </div>
                </div>
              </div>
            </FadeSection>

            {/* Bottom 3 plans */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-stretch">
              <FadeSection delay={80}>
                <div className="relative rounded-2xl border p-8 h-full flex flex-col" style={{ background: 'var(--card)', borderColor: 'var(--border)' }}>
                  <span className="absolute -top-3 left-6 rounded-full px-3 py-1 text-[10px] font-bold uppercase tracking-wide" style={{ background: 'rgba(124,58,237,0.15)', color: 'var(--accent)', border: '1px solid var(--border)' }}>
                    Save 40%
                  </span>
                  <div className="mb-6 mt-1">
                    <h3 className="text-lg font-bold mb-2 uppercase text-white">Starter Pack</h3>
                    <div className="flex items-baseline gap-1">
                      <span className="text-4xl font-extrabold text-white">$5.99</span>
                      <span className="text-sm text-white/50">/week</span>
                    </div>
                    <span className="mt-1 inline-block text-xs font-semibold" style={{ color: 'var(--accent)' }}>$9.99 → $5.99 · Cancel anytime</span>
                  </div>
                  <ul className="space-y-3 flex-1 mb-8">
                    {['60 prompts per week', '4 avatars included', '3 character profiles', 'Cancel anytime'].map((f) => (
                      <li key={f} className="flex items-center gap-2.5 text-sm text-white/70">
                        <IconCheck />{f}
                      </li>
                    ))}
                  </ul>
                  <Link
                    href="/onboarding"
                    className="block w-full rounded-full border py-3 text-center text-sm font-semibold text-white transition-all hover:bg-white/5"
                    style={{ borderColor: 'rgba(255,255,255,0.15)' }}
                  >
                    Get Starter Pack
                  </Link>
                </div>
              </FadeSection>

              <FadeSection delay={160}>
                <div className="rounded-2xl border p-8 h-full flex flex-col" style={{ background: 'var(--card)', borderColor: 'var(--border)' }}>
                  <div className="mb-6">
                    <h3 className="text-lg font-bold mb-2 uppercase text-white">Weekly Pro</h3>
                    <div className="flex items-baseline gap-1">
                      <span className="text-4xl font-extrabold text-white">$15.99</span>
                      <span className="text-sm text-white/50">/week</span>
                    </div>
                  </div>
                  <ul className="space-y-3 flex-1 mb-8">
                    {['300 prompts per week', 'All 4 avatars', '12 character profiles', 'Cancel anytime'].map((f) => (
                      <li key={f} className="flex items-center gap-2.5 text-sm text-white/70">
                        <IconCheck />{f}
                      </li>
                    ))}
                  </ul>
                  <Link
                    href="/onboarding"
                    className="block w-full rounded-full border py-3 text-center text-sm font-semibold text-white transition-all hover:bg-white/5"
                    style={{ borderColor: 'rgba(255,255,255,0.15)' }}
                  >
                    Get Weekly Pro
                  </Link>
                </div>
              </FadeSection>

              <FadeSection delay={240}>
                <div className="relative rounded-2xl p-[1px] h-full" style={{ background: 'linear-gradient(135deg, var(--accent) 0%, rgba(124,58,237,0.2) 100%)' }}>
                  <div className="rounded-2xl p-8 h-full flex flex-col" style={{ background: 'var(--card)' }}>
                    <div className="absolute -top-3.5 left-1/2 -translate-x-1/2">
                      <span className="rounded-full px-3 py-1 text-[10px] font-bold uppercase tracking-widest whitespace-nowrap text-black" style={{ background: 'var(--accent)' }}>
                        Best Value
                      </span>
                    </div>
                    <div className="mb-6 mt-2">
                      <h3 className="text-lg font-bold mb-2 uppercase text-white">Monthly Unlimited</h3>
                      <div className="flex items-baseline gap-1">
                        <span className="text-4xl font-extrabold text-white">$29.99</span>
                        <span className="text-sm text-white/50">/month</span>
                      </div>
                      <span className="mt-1 inline-block text-xs font-semibold" style={{ color: 'var(--accent)' }}>Save $34 vs weekly plan</span>
                    </div>
                    <ul className="space-y-3 flex-1 mb-8">
                      {['Unlimited prompts', 'All four avatars + latest model updates', 'Cancel anytime'].map((f) => (
                        <li key={f} className="flex items-center gap-2.5 text-sm text-white/70">
                          <IconCheck />{f}
                        </li>
                      ))}
                    </ul>
                    <Link
                      href="/onboarding"
                      className="block w-full rounded-full py-3 text-center text-sm font-bold text-white transition-all hover:brightness-110"
                      style={{ 
                        background: 'var(--accent)',
                        boxShadow: '0 0 30px var(--glow)'
                      }}
                    >
                      Get Monthly
                    </Link>
                  </div>
                </div>
              </FadeSection>
            </div>
          </div>
        </section>

        {/* FAQ */}
        <section id="faq" className="py-28 px-6" style={{ zIndex: 1, position: 'relative' }}>
          <div className="mx-auto max-w-2xl">
            <FadeSection className="mb-12 text-center">
              <h2 className="text-3xl sm:text-4xl font-black uppercase tracking-tight text-white">
                FREQUENTLY ASKED QUESTIONS
              </h2>
            </FadeSection>
            <div className="space-y-3">
              {FAQ_ITEMS.map((item, i) => {
                const open = openFaq === i;
                return (
                  <FadeSection key={item.q} delay={i * 50}>
                    <div
                      className="overflow-hidden rounded-2xl border transition-[border-color] duration-200"
                      style={{
                        background: 'var(--card)',
                        borderColor: 'var(--border)',
                        borderLeftWidth: 4,
                        borderLeftColor: open ? 'var(--accent)' : 'var(--border)',
                      }}
                    >
                      <button
                        type="button"
                        className="flex w-full items-center justify-between gap-4 p-5 text-left"
                        onClick={() => setOpenFaq(open ? null : i)}
                        aria-expanded={open}
                      >
                        <span className="text-sm font-semibold text-white sm:text-base">{item.q}</span>
                        <span className="shrink-0 text-lg font-light leading-none" style={{ color: 'var(--accent)' }}>
                          {open ? '−' : '+'}
                        </span>
                      </button>
                      {open && (
                        <div className="border-t px-5 pb-5" style={{ borderColor: 'var(--border)' }}>
                          <div className="pt-4 text-sm leading-relaxed text-white/60">
                            {i === 1 ? (
                              <>
                                Yes. Screenshots are processed by AI to extract context and are not stored permanently.
                                We never sell your data. Full details in our{' '}
                                <Link href="/privacy" className="font-medium hover:underline" style={{ color: 'var(--accent)' }}>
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

        {/* FINAL CTA */}
        <section className="py-28 px-6" style={{ zIndex: 1, position: 'relative' }}>
          <div className="mx-auto max-w-3xl">
            <FadeSection>
              <div className="relative overflow-hidden rounded-3xl border p-12 text-center" style={{ background: 'var(--card)', borderColor: 'rgba(124,58,237,0.2)' }}>
                <div className="pointer-events-none absolute inset-0 opacity-20 blur-[80px]" style={{ background: 'radial-gradient(ellipse at center, var(--accent) 0%, transparent 70%)' }} />
                <div className="relative">
                  <h2 className="text-4xl md:text-5xl font-black leading-tight mb-4 uppercase">
                    <span className="text-white">STOP GUESSING.</span>{' '}
                    <span className="gradient-text">START WINNING.</span>
                  </h2>
                  <p className="mb-10 text-base max-w-lg mx-auto text-white/60">
                    Join the guys who let CharmIQ do the hard part.
                  </p>
                  <Link
                    href="/onboarding"
                    className="inline-block rounded-full px-10 py-4 text-base font-bold text-white transition-all hover:brightness-110"
                    style={{ 
                      background: 'var(--accent)',
                      boxShadow: '0 0 50px var(--glow)'
                    }}
                  >
                    Start Trial
                  </Link>
                </div>
              </div>
            </FadeSection>
          </div>
        </section>

        <InstallAppButton />

        {/* FOOTER */}
        <footer className="border-t px-6 py-10" style={{ borderColor: 'var(--border)', zIndex: 1, position: 'relative' }}>
          <div className="mx-auto max-w-6xl flex flex-col sm:flex-row items-center justify-between gap-6">
            <span className="text-lg font-bold" style={{ color: 'var(--accent)' }}>CharmIQ</span>
            <div className="flex items-center gap-6 text-sm text-white/50">
              <Link href="/privacy" className="hover:text-white transition-colors">Privacy Policy</Link>
              <Link href="/terms" className="hover:text-white transition-colors">Terms of Service</Link>
            </div>
            <span className="text-xs text-white/30">
              © {new Date().getFullYear()} CharmIQ. All rights reserved.
            </span>
          </div>
        </footer>

      </div>
    </>
  );
}
