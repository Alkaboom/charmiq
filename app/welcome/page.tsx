'use client';

import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useState } from 'react';
import { toast } from 'sonner';

import { createClient } from '@/lib/supabase/client';
import { phCapture } from '@/lib/posthog-client';

/* ------------------------------------------------------------------ */
/*  Installed-app welcome / paywall screen                            */
/*  Shown as the entry point when CharmIQ is opened as a PWA / TWA.    */
/*  On the regular website (browser tab) we redirect to `/` so the    */
/*  normal marketing landing page loads instead.                      */
/* ------------------------------------------------------------------ */

export default function WelcomePage() {
  return (
    <Suspense fallback={null}>
      <WelcomeInner />
    </Suspense>
  );
}

function WelcomeInner() {
  const router = useRouter();
  const params = useSearchParams();
  const [ready, setReady] = useState(false);
  const [starting, setStarting] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const forcedFromManifest = params.get('source') === 'pwa';
    const isStandalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as Navigator & { standalone?: boolean }).standalone === true;

    /* In a regular browser → redirect to the marketing site. */
    if (!isStandalone && !forcedFromManifest) {
      router.replace('/');
      return;
    }

    /* Already signed in → skip the paywall, go to the app. */
    void (async () => {
      const supabase = createClient();
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        router.replace('/dashboard');
        return;
      }
      setReady(true);
    })();
  }, [params, router]);

  async function startTrial() {
    setStarting(true);
    try {
      const supabase = createClient();
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        window.location.assign('/upgrade?plan=trial');
        return;
      }
      const res = await fetch('/api/stripe/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ plan: 'trial' }),
      });
      const data = (await res.json()) as { url?: string; error?: string };
      if (!res.ok || !data.url) throw new Error(data.error ?? 'Could not start checkout');
      phCapture('trial_started');
      window.location.href = data.url;
    } catch (e) {
      const msg = e instanceof Error ? e.message : 'Something went wrong';
      toast.error(msg);
      setStarting(false);
    }
  }

  if (!ready) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-accent border-t-transparent" />
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col bg-background px-6 pt-[max(3rem,env(safe-area-inset-top))] pb-[max(1.25rem,env(safe-area-inset-bottom))]">
      {/* Back arrow — discreet, goes to login if user wants to sign in */}
      <button
        type="button"
        onClick={() => router.push('/login')}
        aria-label="Sign in"
        className="mb-8 flex h-9 w-9 items-center justify-center rounded-full text-white/70 transition hover:text-white"
      >
        <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
        </svg>
      </button>

      {/* Headline */}
      <h1 className="text-[2.5rem] font-black uppercase leading-[1.05] tracking-tight text-white sm:text-5xl">
        Charm.
        <br />
        Unlocked.
      </h1>

      {/* Bullet points */}
      <ul className="mt-10 space-y-4">
        <li className="flex items-center gap-4">
          <span className="text-2xl">🔥</span>
          <span className="text-lg font-semibold text-white">The Ultimate Edge</span>
        </li>
        <li className="flex items-center gap-4">
          <span className="text-2xl">💖</span>
          <span className="text-lg font-semibold text-white">Coach Recommended</span>
        </li>
        <li className="flex items-center gap-4">
          <span className="text-2xl">🍯</span>
          <span className="text-lg font-semibold text-white">Proven to Get Replies</span>
        </li>
      </ul>

      <div className="flex-1" />

      {/* Paywall card */}
      <div className="relative mt-8">
        {/* "Elite" floating badge */}
        <div className="absolute -top-3 left-1/2 z-10 -translate-x-1/2">
          <span
            className="inline-block rounded-full bg-gradient-to-r from-[#F0B0FF] to-[#B8C0FF] px-4 py-1 text-[11px] font-bold text-black"
          >
            CharmIQ Elite
          </span>
        </div>

        <div className="rounded-2xl border border-white/10 bg-[#101017] p-6 pt-7">
          <p className="text-center text-xl font-bold text-white">Elevate Your Game</p>

          <button
            type="button"
            onClick={() => void startTrial()}
            disabled={starting}
            className="mt-5 flex w-full items-center justify-center rounded-full bg-gradient-to-r from-[#F5B5FF] via-[#D7BDFF] to-[#B8C0FF] py-4 text-sm font-bold text-black shadow-[0_10px_40px_rgba(200,170,255,0.35)] transition active:scale-[0.99] disabled:opacity-60"
          >
            {starting ? 'Opening checkout…' : 'Start now'}
          </button>

          <p className="mt-4 text-center text-[12px] text-subtext">
            3-day trial, then $5.99/week
          </p>
        </div>
      </div>

      <p className="mt-5 text-center text-[11px] text-subtext/70">
        You can cancel or make changes anytime.
      </p>

      {/* Fine-print links */}
      <div className="mt-4 flex items-center justify-center gap-5 text-[11px] text-subtext/70">
        <a href="mailto:charmiq@googlegroups.com" className="hover:text-white">Email</a>
        <span className="opacity-40">·</span>
        <Link href="/terms" className="hover:text-white">Terms</Link>
        <span className="opacity-40">·</span>
        <button
          type="button"
          onClick={() => router.push('/login')}
          className="hover:text-white"
        >
          Restore
        </button>
        <span className="opacity-40">·</span>
        <Link href="/login" className="hover:text-white">Sign In</Link>
      </div>
    </div>
  );
}
