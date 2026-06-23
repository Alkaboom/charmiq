'use client';

import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useCallback, useEffect, useState } from 'react';
import type { User } from '@supabase/supabase-js';
import { toast } from 'sonner';

import { AnalyticsPageView } from '@/components/AnalyticsPageView';
import { ANALYTICS_EVENTS } from '@/lib/analytics-events';
import { phCapture } from '@/lib/posthog-client';
import { createClient } from '@/lib/supabase/client';
import { useTheme } from '@/lib/theme-context';

type Plan = 'trial' | 'starter' | 'pro' | 'elite';


function IconCheck() {
  return (
    <svg className="h-4 w-4 shrink-0 text-accent" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5" />
    </svg>
  );
}

function ringForPlan(selected: Plan | null, plan: Plan): string {
  return selected === plan ? 'ring-2 ring-accent/50 border-accent/40' : 'border border-white/10';
}

function UpgradeContent() {
  const router = useRouter();
  const { theme } = useTheme();
  const accent = theme.accent;
  const searchParams = useSearchParams();
  const preselect = searchParams.get('plan') as Plan | null;
  const [selected, setSelected] = useState<Plan | null>(preselect && ['trial', 'starter', 'pro', 'elite'].includes(preselect) ? preselect : null);
  const [loading, setLoading] = useState<Plan | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [sessionUser, setSessionUser] = useState<User | null>(null);
  const [showTrial, setShowTrial] = useState(true);
  const [navGateReady, setNavGateReady] = useState(false);
  const [subRow, setSubRow] = useState<{
    status: string | null;
    plan: string | null;
    stripe_customer_id: string | null;
    stripe_subscription_id: string | null;
  } | null>(null);
  const [cancelModalOpen, setCancelModalOpen] = useState(false);
  const [cancelLoading, setCancelLoading] = useState(false);
  const [cancelError, setCancelError] = useState<string | null>(null);
  const [cancelSuccessMsg, setCancelSuccessMsg] = useState<string | null>(null);
  const supabase = createClient();

  useEffect(() => {
    const p = searchParams.get('plan') as Plan | null;
    if (p && ['trial', 'starter', 'pro', 'elite'].includes(p)) {
      setSelected(p);
    }
  }, [searchParams]);

  useEffect(() => {
    void supabase.auth.getUser().then(({ data: { user } }) => {
      setSessionUser(user);
      setAuthReady(true);
      if (user) {
        void fetch('/api/usage')
          .then((r) => r.json())
          .then((d: { plan?: string }) => {
            if (d.plan && d.plan !== 'free') setShowTrial(false);
          })
          .catch(() => undefined);
      }
    });
  }, [supabase.auth]);

  useEffect(() => {
    if (!sessionUser) {
      setSubRow(null);
      setNavGateReady(false);
      return;
    }
    setNavGateReady(false);
    void (async () => {
      try {
        const { data: row } = await supabase
          .from('subscriptions')
          .select('status, plan, stripe_customer_id, stripe_subscription_id')
          .eq('user_id', sessionUser.id)
          .maybeSingle();
        const status = (row as { status?: string | null } | null)?.status ?? null;
        const plan = (row as { plan?: string | null } | null)?.plan ?? null;
        setSubRow(
          row
            ? {
                status: status,
                plan: plan,
                stripe_customer_id: (row as { stripe_customer_id?: string | null }).stripe_customer_id ?? null,
                stripe_subscription_id: (row as { stripe_subscription_id?: string | null })
                  .stripe_subscription_id ?? null,
              }
            : null,
        );
      } catch {
        setSubRow(null);
      } finally {
        setNavGateReady(true);
      }
    })();
  }, [sessionUser, supabase]);

  useEffect(() => {
    phCapture('paywall_viewed', { surface: 'upgrade_page' });
  }, []);

  const checkout = useCallback(
    async (plan: Plan) => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user?.email) {
        router.push(`/login?redirect=upgrade&plan=${encodeURIComponent(plan)}`);
        return;
      }
      setLoading(plan);
      try {
        const res = await fetch('/api/stripe/checkout', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            plan,
            userId: user.id,
            userEmail: user.email,
          }),
        });
        const data = (await res.json()) as { url?: string; error?: string };
        if (!res.ok) throw new Error(data.error ?? 'Checkout failed');
        if (plan === 'trial') {
          phCapture('trial_started');
        }
        if (data.url) window.location.href = data.url;
      } catch (e) {
        toast.error(e instanceof Error ? e.message : 'Something went wrong');
      } finally {
        setLoading(null);
      }
    },
    [router, supabase.auth],
  );

  const handleBackClick = useCallback(() => {
    router.push(sessionUser ? '/dashboard' : '/onboarding');
  }, [router, sessionUser]);

  const confirmUpgradeCancel = useCallback(async () => {
    setCancelLoading(true);
    setCancelError(null);
    try {
      const res = await fetch('/api/stripe/cancel', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({}),
      });
      const data = (await res.json()) as {
        success?: boolean;
        currentPeriodEnd?: string | null;
        error?: string;
        message?: string;
      };
      if (!res.ok) {
        setCancelError(data.error ?? 'Could not cancel. Please try again.');
        return;
      }
      if (data.success) {
        const end = data.currentPeriodEnd;
        const label = end
          ? new Date(end).toLocaleDateString(undefined, {
              weekday: 'long',
              year: 'numeric',
              month: 'long',
              day: 'numeric',
            })
          : '';
        setCancelSuccessMsg(
          `Subscription cancelled. You have access until ${label || 'the end of your billing period'}.`,
        );
        setCancelModalOpen(false);
        const {
          data: { user: u },
        } = await supabase.auth.getUser();
        if (u) {
          const { data: row } = await supabase
            .from('subscriptions')
            .select('status, plan, stripe_customer_id, stripe_subscription_id')
            .eq('user_id', u.id)
            .maybeSingle();
          if (row) {
            const st = (row as { status?: string | null }).status ?? null;
            const pl = (row as { plan?: string | null }).plan ?? null;
            setSubRow({
              status: st,
              plan: pl,
              stripe_customer_id: (row as { stripe_customer_id?: string | null }).stripe_customer_id ?? null,
              stripe_subscription_id: (row as { stripe_subscription_id?: string | null })
                .stripe_subscription_id ?? null,
            });
          }
        }
      }
    } catch {
      setCancelError('Something went wrong. Please try again.');
    } finally {
      setCancelLoading(false);
    }
  }, [supabase]);


  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-background px-4 pb-16 pt-16">
      <AnalyticsPageView event={ANALYTICS_EVENTS.upgradeView} />

      {cancelModalOpen ? (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 p-4 sm:items-center"
          role="dialog"
          aria-modal="true"
          aria-labelledby="upgrade-cancel-title"
        >
          <div className="w-full max-w-sm rounded-2xl border border-white/10 bg-card p-6 shadow-xl">
            <div className="flex items-start justify-between gap-3">
              <h2 id="upgrade-cancel-title" className="font-display text-lg font-semibold text-white">
                Are you sure you want to cancel?
              </h2>
              <button
                type="button"
                onClick={() => { setCancelModalOpen(false); setCancelError(null); }}
                className="shrink-0 rounded-full p-1.5 text-subtext transition hover:bg-white/10 hover:text-white"
              >
                <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            <p className="mt-2 text-sm text-subtext">
              You keep access until your billing period ends. There are no refunds.
            </p>
            {cancelError ? <p className="mt-3 text-sm text-red-400">{cancelError}</p> : null}
            <div className="mt-6 flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:justify-end">
              <button
                type="button"
                onClick={() => { setCancelModalOpen(false); setCancelError(null); }}
                className="rounded-xl bg-accent px-4 py-2.5 text-sm font-bold text-black transition hover:brightness-110"
              >
                Keep Subscription
              </button>
              <button
                type="button"
                disabled={cancelLoading}
                onClick={() => void confirmUpgradeCancel()}
                className="rounded-xl border border-white/20 bg-white/5 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-white/10 disabled:opacity-50"
              >
                {cancelLoading ? 'Cancelling…' : 'Yes, Cancel'}
              </button>
            </div>
          </div>
        </div>
      ) : null}

      <div className="mx-auto w-full max-w-md">
        <button
          type="button"
          onClick={handleBackClick}
          className="text-sm text-subtext hover:text-foreground"
        >
          ← Back
        </button>

        <div className="mt-10 text-center">
          <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-accent/30 bg-accent/[0.06] px-4 py-1.5 text-xs font-semibold text-accent">
            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-accent" />
            Limited Offer Active
          </div>
          <h1 className="font-display text-3xl font-semibold leading-tight tracking-tight text-foreground">
            She replied.<br />
            <span className="text-accent">Don&apos;t leave her waiting.</span>
          </h1>
          <p className="mt-3 text-sm text-subtext">
            $0.99 for 3 days, then $5.99/week. Cancel anytime.
          </p>
        </div>

        <div className="mt-10 space-y-4">
          {/* 3-day trial — hidden once user has/had a paid plan */}
          {showTrial ? (
            <>
              <div
                className={`relative overflow-hidden rounded-2xl border bg-card p-6 transition-shadow ${selected === 'trial' ? 'ring-2 ring-orange-500/50' : ''}`}
                style={{ borderColor: 'rgba(249,115,22,0.4)', boxShadow: '0 0 20px rgba(249,115,22,0.15)' }}
              >
                  <div className="pointer-events-none absolute inset-0 opacity-20 blur-2xl" style={{ background: 'radial-gradient(ellipse at top left, rgba(249,115,22,0.45), transparent 70%)' }} />
                  <div className="relative">
                    <div className="mb-4 flex items-start justify-between gap-4">
                      <div>
                        <span
                          className="mb-1 inline-flex animate-pulse items-center rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white"
                          style={{ background: '#f97316' }}
                        >
                          Limited — 3 Days Only
                        </span>
                        <h2 className="font-display text-xl font-semibold text-foreground">3-Day Trial</h2>
                      </div>
                      <div className="shrink-0 text-right">
                        <div className="font-display text-3xl font-semibold text-foreground">$0.99</div>
                        <div className="text-xs text-subtext">one-time</div>
                      </div>
                    </div>
                    <p className="mb-5 text-sm text-subtext">
                      Then $5.99/week. Cancel anytime.
                    </p>
                    <ul className="mb-5 space-y-2">
                      {['20 prompts total', '4 avatars included', 'Full access for 3 days', 'Auto-renews after trial unless cancelled'].map((f) => (
                        <li key={f} className="flex items-center gap-2.5 text-sm text-foreground/80">
                          <IconCheck />{f}
                        </li>
                      ))}
                    </ul>
                    <button
                      type="button"
                      disabled={loading !== null || !authReady}
                      onClick={() => void checkout('trial')}
                      className="w-full rounded-full py-3.5 text-sm font-bold text-white transition hover:brightness-110 disabled:opacity-50"
                      style={{ background: '#f97316', boxShadow: '0 0 20px rgba(249,115,22,0.35)' }}
                    >
                      {loading === 'trial' ? 'Redirecting...' : 'Start Trial — $0.99'}
                    </button>
                    <p className="mt-2.5 text-center text-xs text-subtext/60">$0.99 today, then $5.99/week</p>
                  </div>
              </div>

              <div className="flex items-center gap-3 py-1">
                <div className="h-px flex-1 bg-white/[0.07]" />
                <span className="text-xs text-subtext/50">or choose a plan</span>
                <div className="h-px flex-1 bg-white/[0.07]" />
              </div>
            </>
          ) : null}

          {/* Starter Pack */}
          <div
            className={`relative rounded-2xl border bg-card p-6 ${ringForPlan(selected, 'starter')}`}
            style={{ borderColor: 'rgba(249,115,22,0.35)', boxShadow: '0 0 16px rgba(249,115,22,0.12)' }}
          >
            <span
              className="absolute -top-3 left-5 rounded-full border px-3 py-1 text-[10px] font-bold uppercase tracking-wide"
              style={{ background: 'rgba(249,115,22,0.14)', color: '#fb923c', borderColor: 'rgba(249,115,22,0.4)' }}
            >
              Save 40%
            </span>
            <div className="mb-4 mt-1 flex items-start justify-between gap-4">
              <div>
                <h2 className="font-display text-lg font-semibold text-foreground">Starter Pack</h2>
                <span className="text-xs font-semibold" style={{ color: '#fb923c' }}>Weekly · Cancel anytime</span>
              </div>
              <div className="flex shrink-0 items-baseline gap-2 text-right">
                <span className="font-display text-2xl font-semibold text-foreground">$5.99</span>
                <span className="text-xs text-subtext">/week</span>
                <span className="text-sm text-subtext/50 line-through">$9.99</span>
              </div>
            </div>
            <ul className="mb-5 space-y-2">
              {['60 prompts per week', '4 avatars included', '3 character profiles', 'Cancel anytime'].map((f) => (
                <li key={f} className="flex items-center gap-2 text-sm text-subtext">
                  <IconCheck />{f}
                </li>
              ))}
            </ul>
            <button
              type="button"
              disabled={loading !== null || !authReady}
              onClick={() => void checkout('starter')}
              className="w-full rounded-xl border border-white/[0.08] py-3 text-sm font-semibold text-foreground transition hover:bg-white/5 disabled:opacity-50"
            >
              {loading === 'starter' ? 'Redirecting...' : 'Get Starter Pack — $5.99/week'}
            </button>
          </div>

          {/* Weekly Pro */}
          <div
            className={`relative rounded-2xl border bg-card p-6 ${ringForPlan(selected, 'pro')}`}
            style={{ borderColor: `${accent}55`, boxShadow: `0 0 20px ${accent}22` }}
          >
            <span
              className="absolute -top-3 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full px-4 py-1 text-xs font-bold text-white"
              style={{ backgroundColor: accent }}
            >
              Most Popular
            </span>
            <div className="mb-1 mt-2 flex items-start justify-between gap-4">
              <div>
                <h2 className="font-display text-lg font-semibold text-foreground">Weekly Pro</h2>
                <p className="mt-1 text-xs font-semibold" style={{ color: accent }}>300 prompts per week</p>
              </div>
              <div className="shrink-0">
                <span className="font-display text-2xl font-semibold text-foreground">$15.99</span>
                <span className="text-xs text-subtext">/week</span>
              </div>
            </div>
            <ul className="mb-5 space-y-2">
              {['300 prompts per week', 'All 4 avatars', '12 character profiles', 'Cancel anytime'].map((f) => (
                <li key={f} className="flex items-center gap-2 text-sm text-foreground">
                  <IconCheck />{f}
                </li>
              ))}
            </ul>
            <button
              type="button"
              disabled={loading !== null || !authReady}
              onClick={() => void checkout('pro')}
              className="w-full rounded-xl py-3 text-sm font-bold text-white transition hover:brightness-110 disabled:opacity-50"
              style={{ backgroundColor: accent, boxShadow: `0 0 20px ${accent}44` }}
            >
              {loading === 'pro' ? 'Redirecting...' : 'Get Weekly Pro — $15.99/week'}
            </button>
          </div>

          {/* Elite / Monthly */}
          <div className={`relative rounded-2xl border bg-card p-6 ${ringForPlan(selected, 'elite')}`}>
            <span className="absolute -top-3 left-5 rounded-full border border-white/20 bg-white/5 px-3 py-1 text-[10px] font-bold uppercase tracking-wide text-subtext">
              Best Value
            </span>
            <div className="mb-1 mt-2 flex items-start justify-between gap-4">
              <h2 className="font-display text-lg font-semibold text-foreground">Elite (Monthly)</h2>
              <div className="shrink-0">
                <span className="font-display text-2xl font-semibold text-foreground">$29.99</span>
                <span className="text-xs text-subtext">/mo</span>
              </div>
            </div>
            <p className="mb-4 text-xs font-semibold text-subtext">Save $34 vs weekly plan</p>
            <ul className="mb-5 space-y-2">
              {['Unlimited prompts', 'All four avatars + latest model updates', 'Cancel anytime'].map((f) => (
                <li key={f} className="flex items-center gap-2 text-sm text-subtext">
                  <IconCheck />{f}
                </li>
              ))}
            </ul>
            <button
              type="button"
              disabled={loading !== null || !authReady}
              onClick={() => void checkout('elite')}
              className="w-full rounded-xl border border-white/[0.08] py-3 text-sm font-semibold text-foreground transition hover:bg-white/5 disabled:opacity-50"
            >
              {loading === 'elite' ? 'Redirecting...' : 'Get Elite — $29.99/mo'}
            </button>
          </div>
        </div>

        {cancelSuccessMsg ? (
          <p className="mt-6 text-center text-xs text-emerald-400/95">{cancelSuccessMsg}</p>
        ) : null}

        {sessionUser && navGateReady ? (
          <div className="mt-6 flex justify-center">
            <button
              type="button"
              onClick={() => {
                setCancelError(null);
                setCancelModalOpen(true);
              }}
              className="text-sm text-gray-400 underline transition hover:text-gray-300"
            >
              Cancel Subscription
            </button>
          </div>
        ) : null}

        <p className="mt-4 text-center text-[10px] leading-relaxed text-subtext/50">
          Secure payments via Stripe. Cancel anytime.
        </p>
        <div className="mt-2.5 flex flex-wrap items-center justify-center gap-x-2 gap-y-0.5 text-[9px] text-subtext/55">
          <button
            type="button"
            onClick={() => void (async () => {
              try {
                const res = await fetch('/api/stripe/portal', { method: 'POST' });
                const data = (await res.json()) as { url?: string; error?: string };
                if (!res.ok) throw new Error(data.error ?? 'Could not open billing portal');
                if (data.url) window.location.href = data.url;
              } catch (e) {
                toast.error(e instanceof Error ? e.message : 'Something went wrong');
              }
            })()}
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

export default function UpgradePage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-background text-subtext">
          Loading…
        </div>
      }
    >
      <UpgradeContent />
    </Suspense>
  );
}
