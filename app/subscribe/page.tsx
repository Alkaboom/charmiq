'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';

type CheckoutPlan = 'trial' | 'starter' | 'weekly' | 'monthly';

function IconCheck() {
  return (
    <svg className="h-4 w-4 shrink-0" style={{ color: '#00FF7F' }} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5" />
    </svg>
  );
}

export default function SubscribePage() {
  const [loading, setLoading] = useState<CheckoutPlan | null>(null);
  const [promoCode, setPromoCode] = useState<string | null>(null);

  // Pick up a shareable promo link like `/subscribe?promo=kevisaintstraight`.
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    const promo = params.get('promo');
    if (promo) setPromoCode(promo.trim());
  }, []);

  async function checkout(plan: CheckoutPlan) {
    setLoading(plan);
    try {
      const res = await fetch('/api/stripe/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ plan, promoCode: promoCode ?? undefined }),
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
    <div
      className="min-h-screen px-4 pb-16 pt-10"
      style={{ background: '#0A0A0F', color: '#FFFFFF', fontFamily: 'Inter, system-ui, sans-serif' }}
    >
      <div className="mx-auto w-full max-w-lg">
        <Link href="/dashboard" className="text-sm transition-colors hover:text-white" style={{ color: '#888888' }}>
          ← Back
        </Link>

        {/* ── Promo code applied (shareable /subscribe?promo=... link) ─── */}
        {promoCode ? (
          <div
            className="mt-6 flex items-center justify-between gap-3 rounded-xl border px-4 py-3 text-sm"
            style={{
              background: 'rgba(0,255,127,0.06)',
              borderColor: 'rgba(0,255,127,0.22)',
            }}
          >
            <div className="min-w-0">
              <span className="font-semibold" style={{ color: '#00FF7F' }}>
                Promo applied:
              </span>{' '}
              <span className="font-mono text-white">{promoCode}</span>
              <p className="mt-0.5 text-xs" style={{ color: '#888888' }}>
                Discount will be applied automatically at checkout.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setPromoCode(null);
                if (typeof window !== 'undefined') {
                  const url = new URL(window.location.href);
                  url.searchParams.delete('promo');
                  window.history.replaceState({}, '', url.toString());
                }
              }}
              className="shrink-0 text-xs underline underline-offset-2 transition-colors hover:text-white"
              style={{ color: '#888888' }}
            >
              Remove
            </button>
          </div>
        ) : null}

        {/* ── Trial banner — single premium block, $0.99 only here ───────── */}
        <div
          className="mt-8 rounded-2xl border p-5 sm:p-6"
          style={{
            background: '#111118',
            borderColor: 'rgba(0, 255, 127, 0.22)',
            boxShadow: '0 0 0 1px rgba(0, 255, 127, 0.06) inset',
          }}
        >
          <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between sm:gap-6">
            <div className="min-w-0 flex-1 space-y-2">
              <p className="text-[11px] font-semibold uppercase tracking-[0.2em]" style={{ color: '#00FF7F' }}>
                3 DAY TRIAL
              </p>
              <h1 className="text-xl font-bold tracking-tight text-white sm:text-2xl">Try CharmIQ for $0.99</h1>
              <p className="text-sm leading-relaxed" style={{ color: '#9a9a9a' }}>
                One-time $0.99. Full access for 3 days. No auto-renewal.
              </p>
            </div>
            <div className="shrink-0 sm:pl-2">
              <button
                type="button"
                disabled={loading !== null}
                onClick={() => void checkout('trial')}
                className="w-full rounded-full px-8 py-3.5 text-sm font-bold transition-all hover:brightness-110 hover:shadow-[0_0_28px_rgba(0,255,127,0.25)] disabled:opacity-50 sm:w-auto sm:min-w-[200px]"
                style={{ background: '#00FF7F', color: '#000000' }}
              >
                {loading === 'trial' ? 'Redirecting…' : 'Start for $0.99'}
              </button>
            </div>
          </div>
        </div>

        {/* ── Plans — no trial / no $0.99 ─────────────────────────────────── */}
        <p className="mt-10 text-center text-xs font-medium uppercase tracking-widest" style={{ color: '#666666' }}>
          Or choose a plan
        </p>

        <div className="mt-6 space-y-4">
          {/* Starter Pack */}
          <div className="relative rounded-2xl border p-6" style={{ background: '#111118', borderColor: 'rgba(255,255,255,0.07)' }}>
            <span
              className="absolute -top-3 left-5 rounded-full px-3 py-1 text-[10px] font-bold uppercase tracking-wide"
              style={{ background: 'rgba(0,255,127,0.12)', color: '#00FF7F', border: '1px solid rgba(0,255,127,0.25)' }}
            >
              Save 40%
            </span>
            <div className="mt-1 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
              <div>
                <h2 className="text-lg font-bold text-white">Starter Pack</h2>
                <p className="mt-0.5 text-xs" style={{ color: '#888888' }}>
                  Weekly subscription · Cancel anytime
                </p>
              </div>
              <div className="flex items-baseline gap-2 sm:text-right">
                <span className="text-2xl font-extrabold text-white">$5.99</span>
                <span className="text-sm" style={{ color: '#888888' }}>
                  {' '}
                  / week
                </span>
                <span className="text-sm line-through" style={{ color: '#555555' }}>
                  $9.99
                </span>
              </div>
            </div>
            <ul className="mt-4 space-y-2">
              {['60 prompts per week', '3 avatars included', '3 character profiles', 'Cancel anytime'].map((f) => (
                <li key={f} className="flex items-center gap-2.5 text-sm" style={{ color: '#CCCCCC' }}>
                  <IconCheck />
                  {f}
                </li>
              ))}
            </ul>
            <button
              type="button"
              disabled={loading !== null}
              onClick={() => void checkout('starter')}
              className="mt-5 w-full rounded-full border py-3 text-sm font-semibold transition-all hover:bg-white/[0.04] disabled:opacity-50"
              style={{ borderColor: 'rgba(255,255,255,0.15)', color: '#FFFFFF' }}
            >
              {loading === 'starter' ? 'Redirecting…' : 'Get Starter Pack'}
            </button>
          </div>

          {/* Weekly */}
          <div className="rounded-2xl border p-6" style={{ background: '#111118', borderColor: 'rgba(255,255,255,0.07)' }}>
            <div className="flex flex-col gap-1 sm:flex-row sm:items-start sm:justify-between">
              <h2 className="text-lg font-bold text-white">Weekly Unlimited</h2>
              <div className="text-left sm:text-right">
                <span className="text-2xl font-extrabold text-white">$15.99</span>
                <span className="text-sm" style={{ color: '#888888' }}>
                  {' '}
                  / week
                </span>
              </div>
            </div>
            <ul className="mt-4 space-y-2">
              {['Unlimited prompts', 'All 4 avatars', 'Cancel anytime'].map((f) => (
                <li key={f} className="flex items-center gap-2.5 text-sm" style={{ color: '#CCCCCC' }}>
                  <IconCheck />
                  {f}
                </li>
              ))}
            </ul>
            <button
              type="button"
              disabled={loading !== null}
              onClick={() => void checkout('weekly')}
              className="mt-5 w-full rounded-full border py-3 text-sm font-semibold transition-all hover:bg-white/[0.04] disabled:opacity-50"
              style={{ borderColor: 'rgba(255,255,255,0.15)', color: '#FFFFFF' }}
            >
              {loading === 'weekly' ? 'Redirecting…' : 'Get Weekly Unlimited'}
            </button>
          </div>

          {/* Monthly */}
          <div className="relative rounded-2xl p-[1px]" style={{ background: 'linear-gradient(135deg, rgba(0,255,127,0.35) 0%, rgba(0,255,127,0.08) 100%)' }}>
            <div className="relative rounded-2xl border border-transparent p-6" style={{ background: '#111118' }}>
              <div className="absolute -top-3 left-1/2 -translate-x-1/2">
                <span
                  className="rounded-full px-3 py-1 text-[10px] font-bold uppercase tracking-widest whitespace-nowrap"
                  style={{ background: '#00FF7F', color: '#000000' }}
                >
                  Best Value
                </span>
              </div>
              <div className="mt-2 flex flex-col gap-1 sm:flex-row sm:items-start sm:justify-between">
                <div>
                  <h2 className="text-lg font-bold text-white">Monthly Unlimited</h2>
                  <p className="mt-1 text-xs font-medium" style={{ color: '#00FF7F' }}>
                    Save $34 vs weekly
                  </p>
                </div>
                <div className="text-left sm:text-right">
                  <span className="text-2xl font-extrabold text-white">$29.99</span>
                  <span className="text-sm" style={{ color: '#888888' }}>
                    {' '}
                    / month
                  </span>
                </div>
              </div>
              <ul className="mt-4 space-y-2">
                {['Unlimited prompts', 'All 4 avatars', 'Cancel anytime'].map((f) => (
                  <li key={f} className="flex items-center gap-2.5 text-sm" style={{ color: '#CCCCCC' }}>
                    <IconCheck />
                    {f}
                  </li>
                ))}
              </ul>
              <button
                type="button"
                disabled={loading !== null}
                onClick={() => void checkout('monthly')}
                className="mt-5 w-full rounded-full py-3 text-sm font-bold transition-all hover:brightness-110 hover:shadow-[0_0_22px_rgba(0,255,127,0.22)] disabled:opacity-50"
                style={{ background: '#00FF7F', color: '#000000' }}
              >
                {loading === 'monthly' ? 'Redirecting…' : 'Get Monthly Unlimited'}
              </button>
            </div>
          </div>
        </div>

        {/* ── Cancellation / Manage subscription ─────────────────────────── */}
        <div
          className="mt-10 rounded-2xl border p-5 sm:p-6"
          style={{ background: '#0e0e14', borderColor: 'rgba(255,255,255,0.06)' }}
        >
          <h3 className="text-sm font-semibold text-white">Cancel or manage your subscription</h3>
          <p className="mt-2 text-xs leading-relaxed" style={{ color: '#888888' }}>
            All subscriptions can be cancelled in one click — no calls, no forms. After cancelling,
            you keep access until the end of the period you&rsquo;ve already paid for, and we
            don&rsquo;t bill you again. <span className="text-white">All purchases are final and we
            do not issue refunds</span>, but cancellation is always free and instant.
          </p>
          <button
            type="button"
            onClick={() => void restore()}
            className="mt-4 w-full rounded-full border py-3 text-sm font-semibold transition-all hover:bg-white/[0.04] sm:w-auto sm:px-6"
            style={{ borderColor: 'rgba(255,255,255,0.15)', color: '#FFFFFF' }}
          >
            Manage / Cancel subscription
          </button>
        </div>

        {/* Transparent trial disclosure */}
        <p className="mt-8 text-center text-[11px] leading-relaxed" style={{ color: '#5c5c5c' }}>
          Trial is a one-time $0.99 charge for 3 days of full access. No auto-renewal.
        </p>

        <p className="mt-4 text-center text-xs" style={{ color: '#555555' }}>
          Secure payments via Stripe.
        </p>
        <div className="mt-3 flex items-center justify-center gap-3">
          <Link href="/privacy" className="text-xs underline underline-offset-2 transition-colors hover:text-white" style={{ color: '#555555' }}>
            Privacy Policy
          </Link>
          <span style={{ color: '#333333' }}>·</span>
          <Link href="/terms" className="text-xs underline underline-offset-2 transition-colors hover:text-white" style={{ color: '#555555' }}>
            Terms of Service
          </Link>
        </div>
      </div>
    </div>
  );
}
