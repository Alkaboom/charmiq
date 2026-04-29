'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';

import { InstallAppButton } from '@/components/InstallAppButton';
import { createClient } from '@/lib/supabase/client';

/* ─── Scroll-fade ──────────────────────────────────────────────────────── */
function useFadeIn() {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const obs = new IntersectionObserver(
      ([entry]) => { if (entry.isIntersecting) { el.classList.add('lp-vis'); obs.disconnect(); } },
      { root: null, rootMargin: '0px 0px 8% 0px', threshold: 0.06 },
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);
  return ref;
}
function Fade({ children, className = '', delay = 0 }: { children: React.ReactNode; className?: string; delay?: number }) {
  const ref = useFadeIn();
  return <div ref={ref} className={`lp-fade ${className}`} style={{ transitionDelay: `${delay}ms` }}>{children}</div>;
}

/* ─── Icon box (Algrow-style small icon container) ─────────────────────── */
function IcoBox({ children }: { children: React.ReactNode }) {
  return (
    <div style={{
      width: 40, height: 40, borderRadius: 9,
      background: 'rgba(109,40,217,0.12)',
      border: '1px solid rgba(124,58,237,0.2)',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      marginBottom: 16, flexShrink: 0,
    }}>
      {children}
    </div>
  );
}

/* ─── Step number badge (for numbered sections) ────────────────────────── */
function StepNum({ n }: { n: number }) {
  return (
    <div style={{
      width: 32, height: 32, borderRadius: 999,
      background: 'rgba(124,58,237,0.12)',
      border: '1px solid rgba(124,58,237,0.25)',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      flexShrink: 0, fontSize: 13, fontWeight: 700, color: '#A855F7',
    }}>
      {n}
    </div>
  );
}

function Checkmark() {
  return (
    <svg className="mt-0.5 h-4 w-4 shrink-0" style={{ color: '#7C3AED' }} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5" />
    </svg>
  );
}
function Star() {
  return (
    <svg className="h-4 w-4" style={{ color: '#A855F7' }} fill="currentColor" viewBox="0 0 20 20">
      <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
    </svg>
  );
}

/* ─── Feature grid data ────────────────────────────────────────────────── */
const GRID_FEATURES = [
  {
    title: 'Reply Generator',
    desc: 'Upload screenshots and get 3 tailored replies in seconds. Context read. Tone matched.',
    icon: <svg width="18" height="18" fill="none" viewBox="0 0 24 24" stroke="rgba(168,85,247,0.9)" strokeWidth={1.8}><path strokeLinecap="round" strokeLinejoin="round" d="M8.625 12a.375.375 0 11-.75 0 .375.375 0 01.75 0zm0 0H8.25m4.125 0a.375.375 0 11-.75 0 .375.375 0 01.75 0zm0 0H12m4.125 0a.375.375 0 11-.75 0 .375.375 0 01.75 0zm0 0h-.375M21 12c0 4.556-4.03 8.25-9 8.25a9.764 9.764 0 01-2.555-.337A5.972 5.972 0 015.41 20.97a5.969 5.969 0 01-.474-.065 4.48 4.48 0 00.978-2.025c.09-.457-.133-.901-.467-1.226C3.93 16.178 3 14.189 3 12c0-4.556 4.03-8.25 9-8.25s9 3.694 9 8.25z" /></svg>,
  },
  {
    title: 'Rizz Paraphraser',
    desc: 'Type what you want to say. Get it rewritten in your avatar\'s style so it actually hits.',
    icon: <svg width="18" height="18" fill="none" viewBox="0 0 24 24" stroke="rgba(168,85,247,0.9)" strokeWidth={1.8}><path strokeLinecap="round" strokeLinejoin="round" d="M16.862 4.487l1.687-1.688a1.875 1.875 0 112.652 2.652L10.582 16.07a4.5 4.5 0 01-1.897 1.13L6 18l.8-2.685a4.5 4.5 0 011.13-1.897l8.932-8.931z" /></svg>,
  },
  {
    title: 'AI Pickup Lines',
    desc: 'Upload her profile. Get 3 openers written specifically for her. Not generic. Never cringe.',
    icon: <svg width="18" height="18" fill="none" viewBox="0 0 24 24" stroke="rgba(168,85,247,0.9)" strokeWidth={1.8}><path strokeLinecap="round" strokeLinejoin="round" d="M9.813 15.904L9 18.75l-.813-2.846a4.5 4.5 0 00-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 003.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 003.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 00-3.09 3.09z" /></svg>,
  },
  {
    title: 'Character Memory',
    desc: 'Builds a full profile for each girl: her vibe, past messages, energy, and patterns, always remembered.',
    icon: <svg width="18" height="18" fill="none" viewBox="0 0 24 24" stroke="rgba(168,85,247,0.9)" strokeWidth={1.8}><path strokeLinecap="round" strokeLinejoin="round" d="M9 12h3.75M9 15h3.75M9 18h3.75m3 .75H18a2.25 2.25 0 002.25-2.25V6.108c0-1.135-.845-2.098-1.976-2.192a48.424 48.424 0 00-1.123-.08m-5.801 0c-.065.21-.1.433-.1.664 0 .414.336.75.75.75h4.5a.75.75 0 00.75-.75 2.25 2.25 0 00-.1-.664m-5.8 0A2.251 2.251 0 0113.5 2.25H15c1.012 0 1.867.668 2.15 1.586m-5.8 0c-.376.023-.75.05-1.124.08C9.095 4.01 8.25 4.973 8.25 6.108V8.25m0 0H4.875c-.621 0-1.125.504-1.125 1.125v11.25c0 .621.504 1.125 1.125 1.125h9.75c.621 0 1.125-.504 1.125-1.125V9.375c0-.621-.504-1.125-1.125-1.125H8.25z" /></svg>,
  },
  {
    title: '4 AI Avatars',
    desc: 'Charmer, Romantic, Smooth, or Freak. Each avatar produces completely different replies and energy.',
    icon: <svg width="18" height="18" fill="none" viewBox="0 0 24 24" stroke="rgba(168,85,247,0.9)" strokeWidth={1.8}><path strokeLinecap="round" strokeLinejoin="round" d="M15.75 6a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0zM4.501 20.118a7.5 7.5 0 0114.998 0A17.933 17.933 0 0112 21.75c-2.676 0-5.216-.584-7.499-1.632z" /></svg>,
  },
  {
    title: 'Mood Detection',
    desc: 'Reads whether she\'s flirty, cold, distant, or interested and adapts your tone in real time.',
    icon: <svg width="18" height="18" fill="none" viewBox="0 0 24 24" stroke="rgba(168,85,247,0.9)" strokeWidth={1.8}><path strokeLinecap="round" strokeLinejoin="round" d="M2.036 12.322a1.012 1.012 0 010-.639C3.423 7.51 7.36 4.5 12 4.5c4.638 0 8.573 3.007 9.963 7.178.07.207.07.431 0 .639C20.577 16.49 16.64 19.5 12 19.5c-4.638 0-8.573-3.007-9.963-7.178z" /><path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /></svg>,
  },
  {
    title: 'Escalation Engine',
    desc: 'Knows when to push into romantic tension, hold back, or ignite an intense moment, on demand.',
    icon: <svg width="18" height="18" fill="none" viewBox="0 0 24 24" stroke="rgba(168,85,247,0.9)" strokeWidth={1.8}><path strokeLinecap="round" strokeLinejoin="round" d="M15.59 14.37a6 6 0 01-5.84 7.38v-4.8m5.84-2.58a14.98 14.98 0 006.16-12.12A14.98 14.98 0 009.631 8.41m5.96 5.96a14.926 14.926 0 01-5.841 2.58m-.119-8.54a6 6 0 00-7.381 5.84h4.8m2.581-5.84a14.927 14.927 0 00-2.58 5.84m2.699 2.7c-.103.021-.207.041-.311.06a15.09 15.09 0 01-2.448-2.448 14.9 14.9 0 01.06-.312m-2.24 2.39a4.493 4.493 0 00-1.757 4.306 4.493 4.493 0 004.306-1.758M16.5 9a1.5 1.5 0 11-3 0 1.5 1.5 0 013 0z" /></svg>,
  },
  {
    title: 'Works Everywhere',
    desc: 'Instagram, WhatsApp, Tinder, Hinge, Snapchat, iMessage, any app, any conversation.',
    icon: <svg width="18" height="18" fill="none" viewBox="0 0 24 24" stroke="rgba(168,85,247,0.9)" strokeWidth={1.8}><path strokeLinecap="round" strokeLinejoin="round" d="M10.5 1.5H8.25A2.25 2.25 0 006 3.75v16.5a2.25 2.25 0 002.25 2.25h7.5A2.25 2.25 0 0018 20.25V3.75a2.25 2.25 0 00-2.25-2.25H13.5m-3 0V3h3V1.5m-3 0h3m-3 8.25h3m-3 3.75h3M6.75 18H17.25" /></svg>,
  },
];

const PLANS = [
  {
    name: 'Starter Pack',
    price: '$5.99',
    period: '/wk',
    tag: 'Save 40%',
    sub: '$9.99 → $5.99 · weekly',
    features: ['60 prompts per week', '4 AI avatars', '3 character profiles', 'Works on any platform', 'Cancel anytime'],
    cta: 'Get Starter Pack',
    highlight: false,
  },
  {
    name: 'Weekly Pro',
    price: '$15.99',
    period: '/wk',
    tag: 'Most Popular',
    sub: 'Best for serious users',
    features: ['300 prompts per week', 'All 4 avatars', '12 character profiles', 'Works on any platform', 'Cancel anytime'],
    cta: 'Get Weekly Pro',
    highlight: true,
  },
  {
    name: 'Monthly Unlimited',
    price: '$29.99',
    period: '/mo',
    tag: 'Best Value',
    sub: 'Save $34 vs weekly plan',
    features: ['Unlimited prompts', 'All 4 avatars + updates', 'Unlimited character profiles', 'Works on any platform', 'Cancel anytime'],
    cta: 'Get Monthly',
    highlight: false,
  },
] as const;

const PLATFORMS = ['Instagram', 'WhatsApp', 'Tinder', 'Snapchat', 'Hinge', 'iMessage', 'Any App'];

const FAQ_ITEMS = [
  { q: 'How does CharmIQ work?', a: 'You upload screenshots of your conversation. CharmIQ reads the context, picks up her texting style, and generates 3 replies tailored to the situation. Pick one, copy it, send it.' },
  { q: 'Is my data private?', a: 'Yes. Screenshots are processed by AI to extract context and are not stored permanently. We never sell your data. Full details in our Privacy Policy.' },
  { q: 'Can I cancel anytime?', a: 'Yes, cancel anytime in Settings. Your access continues until the end of your current billing period. No refunds, all sales are final.' },
  { q: "What's the difference between the avatars?", a: 'Charmer is witty and charismatic. Romantic is deep and warm. Smooth handles every test she throws. Freak is bold, direct, and limitless. Each produces completely different replies.' },
  { q: 'Does it work on any platform?', a: 'Yes. Works for any text-based conversation: Instagram, WhatsApp, Tinder, Snapchat, iMessage, or anything else.' },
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
      window.location.replace(`/auth/callback?code=${encodeURIComponent(code)}&next=${encodeURIComponent('/dashboard')}`);
      return;
    }
    const supabase = createClient();
    supabase.auth.getSession().then(({ data }) => {
      if (data.session) router.replace('/dashboard');
    });
  }, [router]);

  /* shared style tokens */
  const sub = 'rgba(255,255,255,0.68)';    /* lighter subtext */
  const card = '#0e0e10';
  const border = 'rgba(255,255,255,0.07)';

  return (
    <>
      <style>{`
        .lp-fade { opacity:0; transform:translateY(24px); transition:opacity 0.75s cubic-bezier(0.22,1,0.36,1),transform 0.75s cubic-bezier(0.22,1,0.36,1); }
        .lp-vis  { opacity:1; transform:translateY(0); }

        .gradient-text {
          background: linear-gradient(135deg,#C084FC,#A855F7,#9333EA);
          -webkit-background-clip:text; -webkit-text-fill-color:transparent; background-clip:text;
        }

        /* ── Algrow-style feature grid ── */
        .fg { border:1px solid rgba(255,255,255,0.07); border-radius:16px; overflow:hidden; display:grid; grid-template-columns:repeat(4,1fr); }
        @media(max-width:900px){ .fg{ grid-template-columns:repeat(2,1fr); } }
        @media(max-width:520px){ .fg{ grid-template-columns:1fr; } }

        .fc {
          padding:28px 22px;
          border-right:1px solid rgba(255,255,255,0.07);
          border-bottom:1px solid rgba(255,255,255,0.07);
          transition:background 0.15s;
        }
        .fc:hover { background:rgba(124,58,237,0.04); }
        .fc:nth-child(4n)   { border-right:none; }
        .fc:nth-child(n+5)  { border-bottom:none; }
        @media(max-width:900px){
          .fc:nth-child(4n)  { border-right:1px solid rgba(255,255,255,0.07); }
          .fc:nth-child(2n)  { border-right:none; }
          .fc:nth-child(n+7) { border-bottom:none; }
        }
        @media(max-width:520px){
          .fc { border-right:none!important; }
          .fc:last-child { border-bottom:none; }
        }
        .fc-wide {
          grid-column:1/-1; padding:36px 32px;
          border-bottom:none;
          display:flex; gap:48px; align-items:center; justify-content:space-between; flex-wrap:wrap;
        }

        /* ── How it works step icon ── */
        .step-icon {
          width:48px; height:48px; border-radius:12px;
          background:rgba(109,40,217,0.1);
          border:1px solid rgba(124,58,237,0.18);
          display:flex; align-items:center; justify-content:center;
          margin-bottom:18px;
        }

        html { scroll-behavior:smooth; }
        @keyframes fadeUp { from{opacity:0;transform:translateY(18px);}to{opacity:1;transform:translateY(0);} }
        .ha1{animation:fadeUp .65s cubic-bezier(0.22,1,0.36,1) .10s both;}
        .ha2{animation:fadeUp .65s cubic-bezier(0.22,1,0.36,1) .22s both;}
        .ha3{animation:fadeUp .65s cubic-bezier(0.22,1,0.36,1) .36s both;}
        .ha4{animation:fadeUp .65s cubic-bezier(0.22,1,0.36,1) .50s both;}
        .ha5{animation:fadeUp .65s cubic-bezier(0.22,1,0.36,1) .64s both;}

        @keyframes pulse-ring { 0%,100%{opacity:.5;}50%{opacity:1;} }
        .pulse-ring{animation:pulse-ring 2.8s ease-in-out infinite;}

        /* ── Chat reply option hover ── */
        .reply-opt {
          transition: border-color 0.15s, background 0.15s, transform 0.12s;
          cursor: pointer;
        }
        .reply-opt:hover {
          border-color: rgba(124,58,237,0.5) !important;
          background: rgba(124,58,237,0.06) !important;
        }
        .reply-opt:hover span:first-child {
          background: rgba(124,58,237,0.28) !important;
        }
        .reply-opt:active { transform: scale(0.98); }

        /* ── Avatar card interactive ── */
        .av-card {
          display:block; text-decoration:none; color:inherit;
          transition: transform 0.15s cubic-bezier(0.22,1,0.36,1), border-color 0.2s, box-shadow 0.2s;
        }
        .av-card:hover {
          transform: translateY(-4px);
          border-color: rgba(124,58,237,0.45) !important;
          box-shadow: 0 14px 36px rgba(124,58,237,0.16);
        }
        .av-card:active {
          transform: scale(0.96) translateY(0);
          box-shadow: 0 4px 12px rgba(124,58,237,0.1);
        }
      `}</style>

      <div style={{ backgroundColor: '#000', color: '#fff', fontFamily: 'Inter,system-ui,sans-serif', minHeight: '100vh' }}>

        {/* ── PILL NAV ─────────────────────────────────────────────────────── */}
        <div style={{ position: 'fixed', top: 14, left: '50%', transform: 'translateX(-50%)', width: 'calc(100% - 32px)', maxWidth: 1100, zIndex: 50 }}>
          <nav style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', height: 60, borderRadius: 999, background: 'rgba(0,0,0,0.92)', border: '1px solid rgba(120,120,128,0.18)', backdropFilter: 'blur(20px)', padding: '0 12px 0 24px' }}>
            <Link href="/" className="flex items-center gap-2.5 shrink-0">
              <Image src="/charmiq-logo.png" alt="CharmIQ" width={32} height={32} className="rounded-lg" />
              <span style={{ fontSize: 17, fontWeight: 700, color: '#fff' }}>CharmIQ</span>
            </Link>
            <div className="hidden md:flex items-center gap-7" style={{ fontSize: 14.5, color: 'rgba(255,255,255,0.68)' }}>
              {['#features', '#avatars', '#memory', '#pricing', '#faq'].map((h) => (
                <a key={h} href={h} className="hover:text-white transition-colors capitalize">
                  {h.slice(1).replace('-', ' ')}
                </a>
              ))}
            </div>
            <div className="flex items-center gap-2">
              <Link href="/login" className="hidden md:block px-4 py-2 text-[14px] transition-colors hover:text-white" style={{ color: 'rgba(255,255,255,0.68)' }}>Login</Link>
              <Link href="/onboarding" style={{ background: '#7C3AED', borderRadius: 999, padding: '0 22px', height: 40, display: 'flex', alignItems: 'center', fontSize: 14, fontWeight: 600, color: '#fff' }} className="transition hover:brightness-110 whitespace-nowrap">
                Get Started
              </Link>
            </div>
          </nav>
        </div>

        {/* ── HERO ─────────────────────────────────────────────────────────── */}
        <section className="mx-auto flex max-w-4xl flex-col items-center px-6 pb-24 text-center" style={{ paddingTop: 140 }}>
          <div className="ha1 mb-6 inline-flex items-center gap-2 rounded-full border px-4 py-1.5 text-xs font-semibold"
            style={{ borderColor: 'rgba(124,58,237,0.3)', background: 'rgba(124,58,237,0.08)', color: '#A855F7' }}>
            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#A855F7]" />
            Your unfair advantage in her DMs
          </div>

          {/* NO full stops */}
          <h1 className="ha2" style={{ fontSize: 'clamp(2.8rem,7vw,5.2rem)', fontWeight: 900, lineHeight: 1.05, letterSpacing: '-0.03em', maxWidth: 820 }}>
            Stop Overthinking<br />
            <span className="gradient-text">Start Charming</span>
          </h1>

          <p className="ha3 mt-5 max-w-xl text-lg leading-relaxed" style={{ color: 'rgba(255,255,255,0.65)' }}>
            Ten other guys are DMing her. Make sure you&apos;re the interesting one.
          </p>

          <div className="ha4 mt-8 flex flex-wrap items-center justify-center gap-3">
            <Link href="/onboarding" className="rounded-full px-7 py-3.5 text-[15px] font-bold text-white transition hover:brightness-110"
              style={{ background: '#7C3AED', boxShadow: '0 0 28px rgba(124,58,237,0.4)' }}>
              Start Trial →
            </Link>
            <a href="#features" className="rounded-full border px-7 py-3.5 text-[15px] font-semibold transition hover:bg-white/5 hover:border-white/30"
              style={{ borderColor: 'rgba(255,255,255,0.15)', color: 'rgba(255,255,255,0.7)' }}>
              See How It Works
            </a>
          </div>

          {/* Platform pills */}
          <div className="ha5 mt-12">
            <p className="mb-3 text-[11px] font-semibold uppercase tracking-widest" style={{ color: 'rgba(255,255,255,0.35)' }}>Works on</p>
            <div className="flex flex-wrap justify-center gap-2">
              {PLATFORMS.map((p) => (
                <span key={p} className="rounded-full border px-4 py-1.5 text-[13px]"
                  style={{ borderColor: 'rgba(255,255,255,0.09)', color: 'rgba(255,255,255,0.52)', background: 'rgba(255,255,255,0.02)' }}>
                  {p}
                </span>
              ))}
            </div>
          </div>
        </section>

        {/* ── AVATARS ──────────────────────────────────────────────────────── */}
        <section id="avatars" style={{ padding: '60px 24px 0 24px' }}>
          <div className="mx-auto max-w-6xl">
            <Fade className="mb-3 text-center"><p className="text-xs font-semibold uppercase tracking-widest" style={{ color: '#7C3AED' }}>Avatars</p></Fade>
            <Fade delay={60} className="mb-12 text-center">
              <h2 className="text-3xl font-bold sm:text-4xl">Choose Your Style</h2>
              <p className="mt-3 text-sm" style={{ color: 'rgba(255,255,255,0.65)' }}>Four personalities. Completely different outcomes.</p>
            </Fade>
            <div className="grid gap-4 sm:grid-cols-2 md:grid-cols-4 items-stretch">
              {[
                { name: 'Charmer',  emoji: '😏', trait: 'Charismatic · Witty',   desc: 'Magnetic, playful, and always has something sharp to say. Keeps her engaged, guessing, and chasing.',         freak: false },
                { name: 'Romantic', emoji: '🌹', trait: 'Warm · Adoring',         desc: 'Knows exactly how to love her right. Makes her feel seen, at home, adored and deeply special.',             freak: false },
                { name: 'Smooth',   emoji: '🎯', trait: 'Confident · Composed',   desc: 'Handles every test she throws and shuts them down with ease. Confident, composed, and impossible to rattle.',  freak: false },
                { name: 'Freak',    emoji: '🔥', trait: 'Bold · Limitless',       desc: 'No limits. Knows exactly how to intensify the moment and escalate things when it counts.',                     freak: true  },
              ].map(({ name, emoji, trait, desc, freak }, i) => (
                <Fade key={name} delay={i * 70} className="h-full">
                  <Link
                    href="/onboarding"
                    className="av-card"
                    style={{
                      background: freak ? 'rgba(234,88,12,0.12)' : card,
                      border: freak ? '1px solid rgba(249,115,22,0.35)' : `1px solid ${border}`,
                      borderRadius: 14, padding: 24, textAlign: 'center',
                      position: 'relative', height: '100%', display: 'flex',
                      flexDirection: 'column', alignItems: 'center',
                    }}
                  >
                    {freak && (
                      <span style={{ position: 'absolute', top: 12, right: 12, fontSize: 10, fontWeight: 700, color: '#fff', background: 'rgba(234,88,12,0.7)', padding: '2px 8px', borderRadius: 999 }}>18+</span>
                    )}
                    <div style={{
                      width: 56, height: 56, borderRadius: 14,
                      background: freak ? 'rgba(234,88,12,0.15)' : 'rgba(124,58,237,0.1)',
                      border: freak ? '1px solid rgba(249,115,22,0.3)' : '1px solid rgba(124,58,237,0.18)',
                      display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 26, margin: '0 auto 14px',
                    }}>
                      {emoji}
                    </div>
                    <h3 className="mb-1 text-[15px] font-bold text-white">{name}</h3>
                    <span style={{ display: 'inline-block', fontSize: 11, color: freak ? '#FB923C' : '#7C3AED', background: freak ? 'rgba(234,88,12,0.12)' : 'rgba(124,58,237,0.1)', padding: '2px 10px', borderRadius: 999, marginBottom: 10 }}>{trait}</span>
                    <p className="text-sm leading-relaxed" style={{ color: 'rgba(255,255,255,0.65)' }}>{desc}</p>
                  </Link>
                </Fade>
              ))}
            </div>
          </div>
        </section>

        {/* ── HERO CHAT MOCKUP ──────────────────────────────────────────────── */}
        <section className="mx-auto flex max-w-4xl flex-col items-center px-6 pb-24" style={{ paddingTop: 80 }}>
          {/* Chat mockup */}
          <Fade delay={200} className="mt-14 w-full max-w-sm">
            <div style={{ background: card, border: `1px solid ${border}`, borderRadius: 20, padding: 20 }}>
              <div className="mb-4 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="h-2 w-2 rounded-full bg-emerald-400" />
                  <span className="text-xs font-semibold text-white">Your Turn</span>
                </div>
                <span className="text-xs" style={{ color: sub }}>Sofia · Instagram</span>
              </div>
              <div className="mb-4 flex justify-start">
                <div className="max-w-[75%] rounded-2xl rounded-tl-sm px-4 py-2.5 text-sm" style={{ background: 'rgba(255,255,255,0.07)', color: '#fff' }}>
                  haha ok then prove it 😂
                </div>
              </div>
              <div className="space-y-2">
                {[
                  { l: 'A', t: "for you, i'll...but you better make me ramen after" },
                  { l: 'B', t: "you really believe in those fighting abilities huh" },
                  { l: 'C', t: "don't tempt me, your hips would be against the wall before you finished that sentence" },
                ].map(({ l, t }) => (
                  <Link
                    key={l}
                    href="/onboarding"
                    className="reply-opt flex items-start gap-3 rounded-xl px-3 py-2.5 text-xs"
                    style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.06)', display: 'flex', textDecoration: 'none' }}
                  >
                    <span className="mt-px shrink-0 rounded px-1.5 py-0.5 text-[10px] font-bold" style={{ background: 'rgba(124,58,237,0.15)', color: '#A855F7' }}>{l}</span>
                    <span style={{ color: 'rgba(255,255,255,0.72)' }}>{t}</span>
                  </Link>
                ))}
              </div>
            </div>
          </Fade>
        </section>

        {/* ── HOW IT WORKS ─────────────────────────────────────────────────── */}
        <section id="features" style={{ padding: '80px 24px', borderTop: `1px solid ${border}` }}>
          <div className="mx-auto max-w-6xl">
            <Fade className="mb-3 text-center"><p className="text-xs font-semibold uppercase tracking-widest" style={{ color: '#7C3AED' }}>How It Works</p></Fade>
            <Fade delay={60} className="mb-12 text-center">
              <h2 className="text-3xl font-bold sm:text-4xl">Three steps to better texts</h2>
              <p className="mt-3 text-sm" style={{ color: 'rgba(255,255,255,0.68)' }}>Upload. Pick your style. Send better messages.</p>
            </Fade>
            <div className="grid gap-4 md:grid-cols-3">
              {[
                {
                  title: 'Upload Screenshots',
                  desc: 'Add screenshots of your conversation. CharmIQ reads the context and learns how she communicates.',
                  icon: (
                    <svg width="22" height="22" fill="none" viewBox="0 0 24 24" stroke="rgba(168,85,247,0.9)" strokeWidth={1.7}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5m-13.5-9L12 3m0 0l4.5 4.5M12 3v13.5" />
                    </svg>
                  ),
                },
                {
                  title: 'Pick Your Avatar',
                  desc: 'Choose from Charmer, Romantic, Smooth, or Freak. Each has a completely different personality.',
                  icon: (
                    <svg width="22" height="22" fill="none" viewBox="0 0 24 24" stroke="rgba(168,85,247,0.9)" strokeWidth={1.7}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 6a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0zM4.501 20.118a7.5 7.5 0 0114.998 0A17.933 17.933 0 0112 21.75c-2.676 0-5.216-.584-7.499-1.632z" />
                    </svg>
                  ),
                },
                {
                  title: 'Get 3 Replies',
                  desc: 'Instantly receive 3 tailored responses. Pick one, copy it, and send it. Done in under 10 seconds.',
                  icon: (
                    <svg width="22" height="22" fill="none" viewBox="0 0 24 24" stroke="rgba(168,85,247,0.9)" strokeWidth={1.7}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M7.5 8.25h9m-9 3H12m-9.75 1.51c0 1.6 1.123 2.994 2.707 3.227 1.129.166 2.27.293 3.423.379.35.026.67.21.865.501L12 21l2.755-4.133a1.14 1.14 0 01.865-.501 48.172 48.172 0 003.423-.379c1.584-.233 2.707-1.626 2.707-3.228V6.741c0-1.602-1.123-2.995-2.707-3.228A48.394 48.394 0 0012 3c-2.392 0-4.744.175-7.043.513C3.373 3.746 2.25 5.14 2.25 6.741v6.018z" />
                    </svg>
                  ),
                },
              ].map(({ title, desc, icon }, i) => (
                <Fade key={title} delay={i * 80}>
                  <div style={{ background: card, border: `1px solid ${border}`, borderRadius: 14, padding: 28, height: '100%' }}
                    className="transition-colors hover:border-[rgba(124,58,237,0.3)]">
                    <div className="step-icon">{icon}</div>
                    <p style={{ fontSize: 11, fontWeight: 700, color: '#7C3AED', marginBottom: 8, textTransform: 'uppercase', letterSpacing: '0.08em' }}>{i + 1}</p>
                    <h3 className="mb-2 text-[15px] font-bold text-white">{title}</h3>
                    <p className="text-sm leading-relaxed" style={{ color: sub }}>{desc}</p>
                  </div>
                </Fade>
              ))}
            </div>
          </div>
        </section>

        {/* ── CHARACTER MEMORY (Algrow-style numbered breakdown) ───────────── */}
        <section id="memory" style={{ padding: '80px 24px', borderTop: `1px solid ${border}` }}>
          <div className="mx-auto max-w-6xl">
            <div className="grid gap-16 lg:grid-cols-2 lg:items-start">

              {/* Left: numbered steps */}
              <Fade>
                <p className="mb-3 text-xs font-semibold uppercase tracking-widest" style={{ color: '#7C3AED' }}>Character Memory</p>
                <h2 className="text-3xl font-bold leading-tight sm:text-4xl mb-3">
                  It Knows Her<br />
                  <span className="gradient-text">Every Single Time</span>
                </h2>
                <p className="text-base leading-relaxed mb-10" style={{ color: 'rgba(255,255,255,0.6)' }}>
                  Build a profile for every girl you&apos;re talking to. CharmIQ memorises her texting patterns,
                  past messages, energy levels, and personality so every time you open a conversation,
                  it picks up exactly where you left off.
                </p>

                <div className="space-y-8">
                  {[
                    {
                      num: 1,
                      title: 'Build Her Profile',
                      desc: 'Upload screenshots and CharmIQ instantly creates a persistent character: her name, platform, personality, texting style, and energy, all saved.',
                      tag: 'Profile Created',
                    },
                    {
                      num: 2,
                      title: 'Learn Her Patterns',
                      desc: 'Every message you train it on deepens the profile. Her humour, her moods, her flirting style, the way she tests you, all tracked and remembered.',
                      tag: 'Pattern Detected',
                    },
                    {
                      num: 3,
                      title: 'Continue Any Time',
                      desc: 'Open any saved conversation and CharmIQ already has full context. No re-explaining. No starting over. Just instantly better, personalised replies.',
                      tag: 'Ready to Reply',
                    },
                  ].map(({ num, title, desc, tag }) => (
                    <div key={num} className="flex gap-4">
                      <StepNum n={num} />
                      <div>
                        <div className="flex items-center gap-2 mb-1">
                          <h3 className="text-[15px] font-bold text-white">{title}</h3>
                          <span style={{ fontSize: 11, fontWeight: 600, color: '#7C3AED', background: 'rgba(124,58,237,0.1)', padding: '2px 8px', borderRadius: 999, border: '1px solid rgba(124,58,237,0.2)' }}>{tag}</span>
                        </div>
                        <p className="text-sm leading-relaxed" style={{ color: sub }}>{desc}</p>
                      </div>
                    </div>
                  ))}
                </div>

                <Link href="/onboarding" className="mt-10 inline-flex items-center gap-1.5 text-sm font-semibold transition hover:opacity-75"
                  style={{ color: '#A855F7' }}>
                  Try Character Memory →
                </Link>
              </Fade>

              {/* Right: character card */}
              <Fade delay={120}>
                <div style={{ position: 'sticky', top: 80 }}>
                  {/* Outer glow wrapper */}
                  <div style={{ position: 'relative', borderRadius: 22, padding: 1, background: 'linear-gradient(135deg, rgba(124,58,237,0.4), rgba(124,58,237,0.05))' }}>
                    <div style={{ background: '#0d0d10', borderRadius: 21, padding: 24 }}>

                      {/* Header */}
                      <div className="flex items-center justify-between mb-5">
                        <div className="flex items-center gap-3">
                          <div style={{ width: 46, height: 46, borderRadius: 13, background: 'rgba(124,58,237,0.18)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 24, border: '1px solid rgba(124,58,237,0.25)' }}>🌹</div>
                          <div>
                            <p className="text-sm font-bold text-white">Sofia</p>
                            <p className="text-xs" style={{ color: sub }}>Instagram · 3 months</p>
                          </div>
                        </div>
                        <span style={{ background: 'rgba(124,58,237,0.12)', color: '#A855F7', fontSize: 11, fontWeight: 600, padding: '4px 12px', borderRadius: 999, border: '1px solid rgba(124,58,237,0.22)' }}>Charmer</span>
                      </div>

                      {/* Trait chips */}
                      <div className="flex flex-wrap gap-1.5 mb-5">
                        {['Playful', 'Sarcastic', 'Responds fast', 'Tests a lot', 'Gets bored easy'].map((t) => (
                          <span key={t} style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: 999, fontSize: 12, padding: '3px 11px', color: 'rgba(255,255,255,0.6)' }}>{t}</span>
                        ))}
                      </div>

                      {/* Divider */}
                      <div style={{ height: 1, background: 'rgba(255,255,255,0.06)', margin: '16px 0' }} />

                      {/* Stats row */}
                      <div className="grid grid-cols-3 gap-3 mb-5">
                        {[
                          { label: 'Energy', value: 'High 🔥' },
                          { label: 'Vibe', value: 'Flirty 💋' },
                          { label: 'Status', value: 'Active ✓' },
                        ].map(({ label, value }) => (
                          <div key={label} style={{ background: 'rgba(255,255,255,0.04)', borderRadius: 10, padding: '10px 12px' }}>
                            <p style={{ fontSize: 10, color: sub, marginBottom: 3, textTransform: 'uppercase', letterSpacing: '0.06em' }}>{label}</p>
                            <p style={{ fontSize: 13, fontWeight: 600, color: '#fff' }}>{value}</p>
                          </div>
                        ))}
                      </div>

                      {/* Last message analysis */}
                      <div style={{ background: 'rgba(124,58,237,0.06)', border: '1px solid rgba(124,58,237,0.18)', borderRadius: 12, padding: '14px 16px' }}>
                        <p style={{ fontSize: 11, fontWeight: 700, color: '#A855F7', marginBottom: 6, textTransform: 'uppercase', letterSpacing: '0.08em' }}>Last message</p>
                        <p className="text-sm text-white mb-2">&ldquo;haha ok prove it then 😂&rdquo;</p>
                        <div className="flex items-center gap-2">
                          <div style={{ width: 6, height: 6, borderRadius: 999, background: '#A855F7' }} className="pulse-ring" />
                          <p style={{ fontSize: 12, color: sub }}>Flirtatious challenge detected · Push back confidently</p>
                        </div>
                      </div>

                    </div>
                  </div>

                  {/* Below card hint */}
                  <p className="mt-4 text-center text-xs" style={{ color: 'rgba(255,255,255,0.25)' }}>Profile auto-updates with every conversation</p>
                </div>
              </Fade>

            </div>
          </div>
        </section>

        {/* ── FEATURES GRID (Algrow-style) ──────────────────────────────────── */}
        <section style={{ padding: '80px 24px', borderTop: `1px solid ${border}` }}>
          <div className="mx-auto max-w-6xl">
            <Fade className="mb-3 text-center"><p className="text-xs font-semibold uppercase tracking-widest" style={{ color: '#7C3AED' }}>Why CharmIQ?</p></Fade>
            <Fade delay={60} className="mb-10 text-center">
              <h2 className="text-3xl font-bold sm:text-4xl">Powerful tools built for men</h2>
              <p className="mt-3 text-sm" style={{ color: 'rgba(255,255,255,0.68)' }}>Everything you need to text better, in one app.</p>
            </Fade>
            <Fade delay={100}>
              <div className="fg">
                {GRID_FEATURES.map(({ title, desc, icon }) => (
                  <div key={title} className="fc">
                    <IcoBox>{icon}</IcoBox>
                    <p style={{ fontSize: 14, fontWeight: 700, color: '#fff', marginBottom: 7 }}>{title}</p>
                    <p style={{ fontSize: 13, lineHeight: 1.65, color: 'rgba(255,255,255,0.52)' }}>{desc}</p>
                  </div>
                ))}
                {/* Wide bottom cell */}
                <div className="fc-wide">
                  <div style={{ maxWidth: 380 }}>
                    <h3 style={{ fontSize: 22, fontWeight: 700, color: '#fff', marginBottom: 10 }}>One App, Every Conversation</h3>
                    <p style={{ fontSize: 14, lineHeight: 1.7, color: 'rgba(255,255,255,0.52)', marginBottom: 20 }}>
                      Stop switching between note apps, AI tools, and Reddit threads. CharmIQ brings reply generation,
                      character profiling, mood reading, and escalation coaching into one seamless flow.
                    </p>
                    <Link href="/onboarding" style={{ fontSize: 14, fontWeight: 600, color: '#A855F7' }} className="inline-flex items-center gap-1 transition hover:opacity-75">
                      Start for Free →
                    </Link>
                  </div>
                  <div className="flex flex-wrap gap-2 max-w-[280px]">
                    {[
                      { l: 'Instagram', i: '📸' }, { l: 'WhatsApp', i: '💬' },
                      { l: 'Tinder', i: '🔥' },    { l: 'Hinge', i: '💙' },
                      { l: 'Snapchat', i: '👻' },  { l: 'iMessage', i: '📱' },
                    ].map(({ l, i }) => (
                      <div key={l} style={{ background: 'rgba(255,255,255,0.04)', border: `1px solid ${border}`, borderRadius: 10, padding: '8px 14px', display: 'flex', alignItems: 'center', gap: 8 }}>
                        <span style={{ fontSize: 16 }}>{i}</span>
                        <span style={{ fontSize: 13, color: 'rgba(255,255,255,0.62)', fontWeight: 500 }}>{l}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </Fade>
          </div>
        </section>

        {/* ── TESTIMONIALS ─────────────────────────────────────────────────── */}
        <section style={{ padding: '80px 24px', borderTop: `1px solid ${border}` }}>
          <div className="mx-auto max-w-6xl">
            <Fade className="mb-3 text-center"><p className="text-xs font-semibold uppercase tracking-widest" style={{ color: '#7C3AED' }}>Testimonials</p></Fade>
            <Fade delay={60} className="mb-12 text-center"><h2 className="text-3xl font-bold sm:text-4xl">What Users Are Saying</h2></Fade>
            <div className="grid gap-5 md:grid-cols-3">
              {[
                { name: 'Jake M', age: 22, text: 'I went from dry texter to getting dates within a week. The Charmer avatar is genuinely elite.' },
                { name: 'Tyler R', age: 19, text: "I used to overthink every reply for 20 minutes. Now I just open CharmIQ and I'm done in seconds." },
                { name: 'Marcus B', age: 25, text: "The Smooth avatar is exactly what I needed. She told me I was the most interesting guy she'd talked to." },
              ].map(({ name, age, text }, i) => (
                <Fade key={name} delay={i * 80}>
                  <div style={{ background: card, border: `1px solid ${border}`, borderRadius: 14, padding: 28, display: 'flex', flexDirection: 'column', height: '100%' }}>
                    <div className="mb-4 flex gap-0.5">{[...Array(5)].map((_, j) => <Star key={j} />)}</div>
                    <p className="flex-1 text-sm leading-relaxed" style={{ color: 'rgba(255,255,255,0.7)' }}>&ldquo;{text}&rdquo;</p>
                    <div className="mt-6 flex items-center gap-3">
                      <div className="flex h-9 w-9 items-center justify-center rounded-full text-sm font-bold text-white" style={{ background: 'rgba(124,58,237,0.18)' }}>{name[0]}</div>
                      <div>
                        <p className="text-sm font-semibold text-white">{name}</p>
                        <p className="text-xs" style={{ color: sub }}>Age {age}</p>
                      </div>
                    </div>
                  </div>
                </Fade>
              ))}
            </div>
          </div>
        </section>

        {/* ── PRICING ──────────────────────────────────────────────────────── */}
        <section id="pricing" style={{ padding: '80px 24px', borderTop: `1px solid ${border}` }}>
          <div className="mx-auto max-w-6xl">
            <Fade className="mb-3 text-center"><p className="text-xs font-semibold uppercase tracking-widest" style={{ color: '#7C3AED' }}>Pricing</p></Fade>
            <Fade delay={60} className="mb-3 text-center"><h2 className="text-3xl font-bold sm:text-4xl">Explore all plans</h2></Fade>
            <Fade delay={100} className="mb-12 text-center"><p className="text-sm" style={{ color: sub }}>Choose the plan that fits your goals. Cancel anytime.</p></Fade>

            {/* Trial banner */}
            <Fade delay={80} className="mb-8">
              <div style={{ background: 'linear-gradient(100deg,rgba(124,58,237,0.14),rgba(124,58,237,0.04))', border: '1px solid rgba(124,58,237,0.28)', borderRadius: 14, padding: '20px 28px' }}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <div className="flex items-center gap-3 mb-1">
                    <span className="rounded-full px-3 py-0.5 text-[11px] font-bold uppercase tracking-wider text-white" style={{ background: '#7C3AED' }}>Limited Offer</span>
                    <span className="text-xs font-semibold" style={{ color: '#A855F7' }}>3 Days Only</span>
                  </div>
                  <h3 className="text-lg font-bold text-white">3-Day Trial</h3>
                  <p className="text-sm" style={{ color: sub }}>Full access. Then $5.99/week. Cancel anytime.</p>
                </div>
                <div className="flex items-center gap-5 shrink-0">
                  <div>
                    <span className="text-3xl font-extrabold text-white">$0.99</span>
                    <span className="ml-1.5 text-sm" style={{ color: sub }}>one-time</span>
                  </div>
                  <Link href="/onboarding" className="rounded-full px-6 py-2.5 text-sm font-bold text-white transition hover:brightness-110 whitespace-nowrap"
                    style={{ background: '#7C3AED' }}>
                    Start Trial
                  </Link>
                </div>
              </div>
            </Fade>

            {/* 3 plan cards */}
            <div className="grid gap-5 md:grid-cols-3 items-stretch">
              {PLANS.map(({ name, price, period, tag, sub: planSub, features, cta, highlight }, i) => (
                <Fade key={name} delay={i * 80}>
                  <div style={{ background: card, border: highlight ? '1px solid #7C3AED' : `1px solid ${border}`, borderRadius: 20, padding: 32, display: 'flex', flexDirection: 'column', height: '100%', position: 'relative' }}>
                    {highlight && (
                      <div style={{ position: 'absolute', top: -14, left: '50%', transform: 'translateX(-50%)' }}>
                        <span className="rounded-full px-3 py-1 text-[11px] font-bold uppercase tracking-wide text-white whitespace-nowrap" style={{ background: '#7C3AED' }}>{tag}</span>
                      </div>
                    )}
                    {!highlight && <span className="mb-3 inline-block rounded-full px-3 py-1 text-[11px] font-bold uppercase" style={{ background: 'rgba(124,58,237,0.1)', color: '#A855F7' }}>{tag}</span>}
                    {highlight && <div style={{ marginBottom: 12 }} />}
                    <h3 className="text-base font-bold text-white">{name}</h3>
                    <div className="mt-2 flex items-baseline gap-1">
                      <span className="text-4xl font-extrabold text-white">{price}</span>
                      <span className="text-sm" style={{ color: sub }}>{period}</span>
                    </div>
                    <p className="mt-1 text-xs" style={{ color: sub }}>{planSub}</p>
                    <Link href="/onboarding" className="mt-5 block w-full rounded-xl py-3 text-center text-sm font-semibold transition"
                      style={highlight
                        ? { background: '#7C3AED', color: '#fff', boxShadow: '0 0 20px rgba(124,58,237,0.3)' }
                        : { background: 'rgba(255,255,255,0.06)', color: '#fff', border: `1px solid rgba(255,255,255,0.1)` }
                      }>{cta}</Link>
                    <div className="mt-6 space-y-3 flex-1">
                      {features.map((f) => (
                        <div key={f} className="flex items-start gap-2.5 text-sm" style={{ color: 'rgba(255,255,255,0.65)' }}>
                          <Checkmark />{f}
                        </div>
                      ))}
                    </div>
                  </div>
                </Fade>
              ))}
            </div>

            {/* Comparison table */}
            <Fade delay={200} className="mt-12">
              <h3 className="mb-5 text-center text-lg font-bold text-white">Plan Features</h3>
              <div style={{ background: card, border: `1px solid ${border}`, borderRadius: 14, overflow: 'hidden' }}>
                <table className="w-full text-sm">
                  <thead>
                    <tr style={{ borderBottom: `1px solid ${border}` }}>
                      <th className="px-6 py-4 text-left font-semibold text-white">Feature</th>
                      {PLANS.map((p) => (
                        <th key={p.name} className={`px-4 py-4 text-center font-semibold ${p.highlight ? 'text-[#A855F7]' : 'text-white'}`}>{p.name.split(' ')[0]}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {[
                      { label: 'Prompts per week', vals: ['60', '300', 'Unlimited'] },
                      { label: 'AI Avatars', vals: ['All 4', 'All 4', 'All 4 + updates'] },
                      { label: 'Character profiles', vals: ['3', '12', 'Unlimited'] },
                      { label: 'Rizz Paraphraser', vals: ['✓', '✓', '✓'] },
                      { label: 'AI Pickup Lines', vals: ['✓', '✓', '✓'] },
                      { label: 'Character Memory', vals: ['✓', '✓', '✓'] },
                    ].map(({ label, vals }) => (
                      <tr key={label} style={{ borderBottom: '1px solid rgba(255,255,255,0.04)' }}>
                        <td className="px-6 py-3.5" style={{ color: 'rgba(255,255,255,0.55)' }}>{label}</td>
                        {vals.map((v, vi) => (
                          <td key={vi} className="px-4 py-3.5 text-center" style={{ color: vi === 1 ? '#A855F7' : 'rgba(255,255,255,0.65)' }}>{v}</td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Fade>
          </div>
        </section>

        {/* ── FAQ ──────────────────────────────────────────────────────────── */}
        <section id="faq" style={{ padding: '80px 24px', borderTop: `1px solid ${border}` }}>
          <div className="mx-auto max-w-2xl">
            <Fade className="mb-3 text-center"><p className="text-xs font-semibold uppercase tracking-widest" style={{ color: '#7C3AED' }}>FAQ</p></Fade>
            <Fade delay={60} className="mb-10 text-center">
              <h2 className="text-3xl font-bold sm:text-4xl">Your Questions, Answered</h2>
              <p className="mt-3 text-sm" style={{ color: 'rgba(255,255,255,0.68)' }}>Everything you need to know about CharmIQ.</p>
            </Fade>
            <div className="space-y-2">
              {FAQ_ITEMS.map((item, i) => {
                const open = openFaq === i;
                return (
                  <Fade key={item.q} delay={i * 40}>
                    <div style={{ background: card, border: `1px solid ${border}`, borderRadius: 12, overflow: 'hidden' }}>
                      <button type="button" className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left"
                        onClick={() => setOpenFaq(open ? null : i)}>
                        <span className="text-sm font-semibold text-white">{item.q}</span>
                        <span className="shrink-0 text-xl font-light" style={{ color: '#7C3AED' }}>{open ? '−' : '+'}</span>
                      </button>
                      {open && (
                        <div className="px-5 pb-5 text-sm leading-relaxed" style={{ color: sub, borderTop: `1px solid rgba(255,255,255,0.05)`, paddingTop: 16 }}>
                          {i === 1 ? (
                            <>Yes. Screenshots are processed by AI to extract context and are not stored permanently. We never sell your data. Full details in our{' '}
                              <Link href="/privacy" className="font-medium hover:underline" style={{ color: '#7C3AED' }}>Privacy Policy</Link>.</>
                          ) : item.a}
                        </div>
                      )}
                    </div>
                  </Fade>
                );
              })}
            </div>
          </div>
        </section>

        {/* ── FINAL CTA ────────────────────────────────────────────────────── */}
        <section style={{ padding: '80px 24px', borderTop: `1px solid ${border}`, textAlign: 'center' }}>
          <div className="mx-auto max-w-2xl">
            <Fade>
              <h2 className="text-3xl font-bold sm:text-4xl">
                Ready to take control<br />
                <span className="gradient-text">of your conversations?</span>
              </h2>
              <p className="mt-4 text-base" style={{ color: 'rgba(255,255,255,0.68)' }}>Join the guys who let CharmIQ do the hard part.</p>
              <Link href="/onboarding" className="mt-8 inline-block rounded-full px-9 py-3.5 text-base font-bold text-white transition hover:brightness-110"
                style={{ background: '#7C3AED', boxShadow: '0 0 36px rgba(124,58,237,0.4)' }}>
                Get Started Now →
              </Link>
            </Fade>
          </div>
        </section>

        <InstallAppButton />

        {/* ── FOOTER ───────────────────────────────────────────────────────── */}
        <footer style={{ borderTop: `1px solid rgba(255,255,255,0.06)`, padding: '48px 24px' }}>
          <div className="mx-auto max-w-6xl">
            <div className="flex flex-col gap-10 md:flex-row md:items-start md:justify-between">
              <div>
                <div className="flex items-center gap-2.5">
                  <Image src="/charmiq-logo.png" alt="CharmIQ" width={26} height={26} className="rounded-md" />
                  <span className="text-base font-bold text-white">CharmIQ</span>
                </div>
                <p className="mt-3 max-w-xs text-sm leading-relaxed" style={{ color: 'rgba(255,255,255,0.68)' }}>The AI texting coach for men. Secure, fast, and seamless.</p>
              </div>
              <div className="grid grid-cols-2 gap-10 sm:grid-cols-3">
                <div>
                  <h4 className="mb-4 text-xs font-semibold uppercase tracking-wider text-white">Product</h4>
                  <ul className="space-y-3 text-sm" style={{ color: sub }}>
                    {['#features:Features', '#avatars:Avatars', '#pricing:Pricing', '#faq:FAQ'].map((x) => {
                      const [href, label] = x.split(':');
                      return <li key={label}><a href={href} className="hover:text-white transition-colors">{label}</a></li>;
                    })}
                  </ul>
                </div>
                <div>
                  <h4 className="mb-4 text-xs font-semibold uppercase tracking-wider text-white">Account</h4>
                  <ul className="space-y-3 text-sm" style={{ color: sub }}>
                    <li><Link href="/login"   className="hover:text-white transition-colors">Login</Link></li>
                    <li><Link href="/signup"  className="hover:text-white transition-colors">Sign Up</Link></li>
                    <li><Link href="/upgrade" className="hover:text-white transition-colors">Upgrade</Link></li>
                  </ul>
                </div>
                <div>
                  <h4 className="mb-4 text-xs font-semibold uppercase tracking-wider text-white">Legal</h4>
                  <ul className="space-y-3 text-sm" style={{ color: sub }}>
                    <li><Link href="/privacy" className="hover:text-white transition-colors">Privacy Policy</Link></li>
                    <li><Link href="/terms"   className="hover:text-white transition-colors">Terms of Service</Link></li>
                  </ul>
                </div>
              </div>
            </div>
            <div className="mt-10 flex flex-col items-center justify-between gap-4 border-t pt-8 sm:flex-row"
              style={{ borderColor: 'rgba(255,255,255,0.06)' }}>
              <p className="text-xs" style={{ color: 'rgba(255,255,255,0.28)' }}>© {new Date().getFullYear()} CharmIQ. All rights reserved.</p>
              <p className="text-xs" style={{ color: 'rgba(255,255,255,0.18)' }}>Built for men who want to stop overthinking.</p>
            </div>
          </div>
        </footer>

      </div>
    </>
  );
}
