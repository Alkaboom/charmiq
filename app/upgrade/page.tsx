'use client';

import Link from 'next/link';
import { useState } from 'react';
import { toast } from 'sonner';

type Plan = 'trial' | 'starter' | 'weekly' | 'monthly';

function IconCheck() {
  return (
    <svg className="h-4 w-4 shrink-0 text-accent" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5" />
    </svg>
  );
}

export default function UpgradePage() {
  const [loading, setLoading] = useState<Plan | null>(null);

  async function checkout(plan: Plan) {
    setLoading(plan);
    try {
      const res = await fetch('/api/stripe/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ plan }),
      });
      const data = await res.json() as { url?: string; error?: string };
      if (!res.ok) throw new Error(data.error ?? 'Checkout failed');
      if (data.url) window.location.href = data.url;
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Something went wrong');
    } finally {
      setLoading(null);
    }
  }

  async function restore() {
    try {
      const res = await fetch('/api/stripe/portal', { method: 'POST' });
      const data = await res.json() as { url?: string; error?: string };
      if (!res.ok) throw new Error(data.error ?? 'Could not open billing portal');
      if (data.url) window.location.href = data.url;
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Something went wrong');
    }
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-background px-4 pb-24 pt-16">
      <div className="mx-auto w-full max-w-md">
        <Link href="/dashboard" className="text-sm text-subtext hover:text-white">
          ← Back
        </Link>

        <div className="mt-10 text-center">
          <div className="inline-flex items-center gap-2 rounded-full border border-accent/30 bg-accent/[0.06] px-4 py-1.5 text-xs font-semibold text-accent mb-5">
            <span className="h-1.5 w-1.5 rounded-full bg-accent animate-pulse" />
            Limited Offer Active
          </div>
          <h1 className="text-3xl font-extrabold leading-tight text-white">
            She replied.<br />
            <span className="text-accent">Don&apos;t leave her waiting.</span>
          </h1>
          <p className="mt-3 text-sm text-subtext">
            Try CharmIQ for just $0.99 — 3 days full access.
          </p>
        </div>

        <div className="mt-10 space-y-4">

          {/* 99p Trial */}
          <div className="relative overflow-hidden rounded-2xl p-[1px]" style={{ background: 'linear-gradient(135deg, #00FF7F, rgba(0,255,127,0.25))' }}>
            <div className="relative rounded-2xl bg-[#0e1a0e] p-6">
              <div className="pointer-events-none absolute inset-0 opacity-10 blur-2xl" style={{ background: 'radial-gradient(ellipse at top left, #00FF7F, transparent 70%)' }} />
              <div className="relative">
                <div className="flex items-start justify-between gap-4 mb-4">
                  <div>
                    <span className="inline-flex items-center rounded-full bg-accent px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-black animate-pulse mb-1">
                      Limited — 3 Days Only
                    </span>
                    <h2 className="text-xl font-extrabold text-white">Try For $0.99</h2>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="text-3xl font-extrabold text-white">$0.99</div>
                    <div className="text-xs text-subtext">for 3 days</div>
                  </div>
                </div>
                <ul className="space-y-2 mb-5">
                  {['20 prompts total', '4 avatars included', 'Full access for 3 days', 'Auto-renews unless cancelled'].map((f) => (
                    <li key={f} className="flex items-center gap-2.5 text-sm text-white/80">
                      <IconCheck />{f}
                    </li>
                  ))}
                </ul>
                <button
                  type="button"
                  disabled={loading !== null}
                  onClick={() => void checkout('trial')}
                  className="w-full rounded-full bg-accent py-3.5 text-sm font-bold text-black transition hover:shadow-glow disabled:opacity-50"
                >
                  {loading === 'trial' ? 'Redirecting...' : 'Start 3-Day Trial — $0.99'}
                </button>
                <p className="mt-2.5 text-center text-xs text-subtext/60">Cancel before 3 days to avoid renewal</p>
              </div>
            </div>
          </div>

          {/* Divider */}
          <div className="flex items-center gap-3 py-1">
            <div className="h-px flex-1 bg-white/[0.07]" />
            <span className="text-xs text-subtext/50">or choose a plan</span>
            <div className="h-px flex-1 bg-white/[0.07]" />
          </div>

          {/* Starter Pack */}
          <div className="relative rounded-2xl border border-white/10 bg-card p-6">
            <span className="absolute -top-3 left-5 rounded-full border border-accent/25 bg-accent/10 px-3 py-1 text-[10px] font-bold uppercase tracking-wide text-accent">
              Save 40%
            </span>
            <div className="flex items-start justify-between gap-4 mb-4 mt-1">
              <div>
                <h2 className="text-lg font-semibold text-white">Starter Pack</h2>
                <span className="text-xs font-semibold text-accent">Weekly · Cancel anytime</span>
              </div>
              <div className="text-right shrink-0 flex items-baseline gap-2">
                <span className="text-2xl font-extrabold text-white">$5.99</span>
                <span className="text-xs text-subtext">/week</span>
                <span className="text-sm line-through text-subtext/50">$9.99</span>
              </div>
            </div>
            <ul className="space-y-2 mb-5">
              {['60 prompts per week', '4 avatars included', '3 character profiles', 'Cancel anytime'].map((f) => (
                <li key={f} className="flex items-center gap-2 text-sm text-subtext">
                  <IconCheck />{f}
                </li>
              ))}
            </ul>
            <button
              type="button"
              disabled={loading !== null}
              onClick={() => void checkout('starter')}
              className="w-full rounded-xl border border-white/15 py-3 text-sm font-semibold text-white transition hover:bg-white/5 disabled:opacity-50"
            >
              {loading === 'starter' ? 'Redirecting...' : 'Get Starter Pack — $5.99/week'}
            </button>
          </div>

          {/* Weekly Pro */}
          <div className="rounded-2xl border border-white/10 bg-card p-6">
            <div className="flex items-start justify-between gap-4 mb-4">
              <h2 className="text-lg font-semibold text-white">Weekly Pro</h2>
              <div className="shrink-0">
                <span className="text-2xl font-extrabold text-white">$15.99</span>
                <span className="text-xs text-subtext">/week</span>
              </div>
            </div>
            <ul className="space-y-2 mb-5">
              {['300 prompts per week', 'All 4 avatars', '12 character profiles', 'Cancel anytime'].map((f) => (
                <li key={f} className="flex items-center gap-2 text-sm text-subtext">
                  <IconCheck />{f}
                </li>
              ))}
            </ul>
            <button
              type="button"
              disabled={loading !== null}
              onClick={() => void checkout('weekly')}
              className="w-full rounded-xl border border-white/15 py-3 text-sm font-semibold text-white transition hover:bg-white/5 disabled:opacity-50"
            >
              {loading === 'weekly' ? 'Redirecting...' : 'Get Weekly Pro — $15.99/week'}
            </button>
          </div>

          {/* Monthly — Best Value */}
          <div className="relative rounded-2xl border border-accent/30 bg-card p-6 shadow-glow-sm">
            <span className="absolute -top-3 left-1/2 -translate-x-1/2 rounded-full bg-accent px-4 py-1 text-xs font-bold text-black whitespace-nowrap">
              Best Value
            </span>
            <div className="flex items-start justify-between gap-4 mb-1 mt-2">
              <h2 className="text-lg font-semibold text-white">Monthly Unlimited</h2>
              <div className="shrink-0">
                <span className="text-2xl font-extrabold text-white">$29.99</span>
                  <span className="text-xs text-subtext">/mo</span>
              </div>
            </div>
            <p className="text-xs font-semibold text-accent mb-4">Save $34 vs weekly plan</p>
            <ul className="space-y-2 mb-5">
              {['Unlimited prompts', 'All four avatars + latest model updates', 'Cancel anytime'].map((f) => (
                <li key={f} className="flex items-center gap-2 text-sm text-white">
                  <IconCheck />{f}
                </li>
              ))}
            </ul>
            <button
              type="button"
              disabled={loading !== null}
              onClick={() => void checkout('monthly')}
              className="w-full rounded-xl bg-accent py-3 text-sm font-bold text-black transition hover:shadow-glow disabled:opacity-50"
            >
              {loading === 'monthly' ? 'Redirecting...' : 'Get Monthly — $29.99/mo'}
            </button>
          </div>

        </div>

        <p className="mt-6 text-center text-[10px] leading-relaxed text-subtext/50">
          Secure payments via Stripe. Cancel anytime.
        </p>
        <div className="mt-2.5 flex flex-wrap items-center justify-center gap-x-2 gap-y-0.5 text-[9px] text-subtext/55">
          <button
            type="button"
            onClick={() => void restore()}
            className="underline transition hover:text-subtext"
          >
            Restore purchase
          </button>
          <span className="text-subtext/20">·</span>
          <Link href="/privacy" className="underline transition hover:text-subtext">
            Privacy
          </Link>
          <span className="text-subtext/20">·</span>
          <Link href="/terms" className="underline transition hover:text-subtext">
            Terms
          </Link>
        </div>
      </div>
    </div>
  );
}
