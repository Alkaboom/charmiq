'use client';

import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useCallback, useEffect, useState } from 'react';
import type { User } from '@supabase/supabase-js';
import { toast } from 'sonner';

import { createClient } from '@/lib/supabase/client';
import { hasSubscriptionHistoryForFullAppAccess } from '@/lib/paid-subscription-core';

type Plan = 'trial' | 'starter' | 'pro' | 'elite';

/** Dev / owner: full app access; bypass upgrade “sign out to leave” flow. */
function isDevOrAdminSession(email: string | null | undefined): boolean {
  if (!email) return false;
  const e = email.trim().toLowerCase();
  const fromEnv = process.env.NEXT_PUBLIC_ADMIN_EMAIL?.trim().toLowerCase();
  if (fromEnv && e === fromEnv) return true;
  return e === 'redacted@example.invalid';
}

/** Cancel link visibility from Supabase only (not Stripe GET). */
function shouldShowCancelFromSubscriptionRow(
  row: { status: string | null; plan: string | null } | null,
): boolean {
  if (!row) return false;
  const s = (row.status ?? '').toLowerCase();
  const p = (row.plan ?? 'free').toLowerCase();
  if (s === 'active' || s === 'trialing' || s === 'cancelling' || s === 'canceling') return true;
  if (p && p !== 'free') return true;
  return false;
}

function IconCheck() {
  return (
    <svg className="h-4 w-4 shrink-0 text-accent" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5" />
    </svg>
  );
}

function ringForPlan(selected: Plan | null, plan: Plan): string {
  return selected === plan ? 'ring-2 ring-violet/50 border-violet/40' : 'border border-white/10';
}

function UpgradeContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const preselect = searchParams.get('plan') as Plan | null;
  const [selected, setSelected] = useState<Plan | null>(preselect && ['trial', 'starter', 'pro', 'elite'].includes(preselect) ? preselect : null);
  const [loading, setLoading] = useState<Plan | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [sessionUser, setSessionUser] = useState<User | null>(null);
  const [backDialogOpen, setBackDialogOpen] = useState(false);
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
        console.log('Sub status:', status, 'Plan:', plan);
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
    if (!sessionUser) {
      router.push('/');
      return;
    }
    if (isDevOrAdminSession(sessionUser.email)) {
      router.push('/dashboard');
      return;
    }
    if (!navGateReady) return;
    if (hasSubscriptionHistoryForFullAppAccess(subRow)) {
      router.push('/dashboard');
      return;
    }
    setBackDialogOpen(true);
  }, [router, sessionUser, navGateReady, subRow]);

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
            console.log('Sub status:', st, 'Plan:', pl);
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

  const signOutAndGoHome = useCallback(async () => {
    const { error } = await supabase.auth.signOut();
    if (error) {
      toast.error(error.message);
      return;
    }
    setBackDialogOpen(false);
    router.replace('/');
    router.refresh();
  }, [router, supabase.auth]);

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-background px-4 pb-24 pt-16">
      {backDialogOpen ? (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 p-4 sm:items-center"
          role="dialog"
          aria-modal="true"
          aria-labelledby="upgrade-back-title"
        >
          <div className="w-full max-w-sm rounded-2xl border border-white/10 bg-card p-6 shadow-xl">
            <h2 id="upgrade-back-title" className="text-lg font-semibold text-white">
              Sign out?
            </h2>
            <p className="mt-2 text-sm text-subtext">
              You haven&apos;t subscribed yet. Sign out to return to the home page, or stay here to choose a plan.
            </p>
            <div className="mt-6 flex flex-col gap-2 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={() => setBackDialogOpen(false)}
                className="rounded-xl border border-white/15 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-white/5"
              >
                Stay
              </button>
              <button
                type="button"
                onClick={() => void signOutAndGoHome()}
                className="rounded-xl bg-accent px-4 py-2.5 text-sm font-bold text-black transition hover:brightness-110"
              >
                Sign out & go home
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {cancelModalOpen ? (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 p-4 sm:items-center"
          role="dialog"
          aria-modal="true"
          aria-labelledby="upgrade-cancel-title"
        >
          <div className="w-full max-w-sm rounded-2xl border border-white/10 bg-card p-6 shadow-xl">
            <div className="flex items-start justify-between gap-3">
              <h2 id="upgrade-cancel-title" className="text-lg font-semibold text-white">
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
          className="text-sm text-subtext hover:text-white"
        >
          ← Back
        </button>

        <div className="mt-10 text-center">
          <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-accent/30 bg-accent/[0.06] px-4 py-1.5 text-xs font-semibold text-accent">
            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-accent" />
            Limited Offer Active
          </div>
          <h1 className="text-3xl font-extrabold leading-tight text-white">
            She replied.<br />
            <span className="text-accent">Don&apos;t leave her waiting.</span>
          </h1>
          <p className="mt-3 text-sm text-subtext">
            £0.00 for 3 days, then £5.99/week. Card required. Cancel before day 4 to pay nothing.
          </p>
        </div>

        <div className="mt-10 space-y-4">
          {/* 3-day free trial — hidden once user has/had a paid plan */}
          {showTrial ? (
            <>
              <div
                className={`relative overflow-hidden rounded-2xl p-[1px] transition-shadow ${selected === 'trial' ? 'ring-2 ring-violet/60' : ''}`}
                style={{ background: 'linear-gradient(135deg, #00FF7F, rgba(0,255,127,0.25))' }}
              >
                <div className={`relative rounded-2xl bg-[#0e1a0e] p-6 ${ringForPlan(selected, 'trial')}`}>
                  <div className="pointer-events-none absolute inset-0 opacity-10 blur-2xl" style={{ background: 'radial-gradient(ellipse at top left, #00FF7F, transparent 70%)' }} />
                  <div className="relative">
                    <div className="mb-4 flex items-start justify-between gap-4">
                      <div>
                        <span className="mb-1 inline-flex animate-pulse items-center rounded-full bg-accent px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-black">
                          Limited — 3 Days Only
                        </span>
                        <h2 className="text-xl font-extrabold text-white">3-Day Free Trial</h2>
                      </div>
                      <div className="shrink-0 text-right">
                        <div className="text-3xl font-extrabold text-white">£0.00</div>
                        <div className="text-xs text-subtext">for 3 days</div>
                      </div>
                    </div>
                    <p className="mb-5 text-sm text-subtext">
                      Then £5.99/week. Card required. Cancel anytime before day 4.
                    </p>
                    <ul className="mb-5 space-y-2">
                      {['20 prompts total', '4 avatars included', 'Full access for 3 days', 'Auto-renews after trial unless cancelled'].map((f) => (
                        <li key={f} className="flex items-center gap-2.5 text-sm text-white/80">
                          <IconCheck />{f}
                        </li>
                      ))}
                    </ul>
                    <button
                      type="button"
                      disabled={loading !== null || !authReady}
                      onClick={() => void checkout('trial')}
                      className="w-full rounded-full bg-accent py-3.5 text-sm font-bold text-black transition hover:shadow-glow disabled:opacity-50"
                    >
                      {loading === 'trial' ? 'Redirecting...' : 'Start Free Trial'}
                    </button>
                    <p className="mt-2.5 text-center text-xs text-subtext/60">Cancel before day 4 to pay nothing</p>
                  </div>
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
          <div className={`relative rounded-2xl border bg-card p-6 ${ringForPlan(selected, 'starter')}`}>
            <span className="absolute -top-3 left-5 rounded-full border border-accent/25 bg-accent/10 px-3 py-1 text-[10px] font-bold uppercase tracking-wide text-accent">
              Save 40%
            </span>
            <div className="mb-4 mt-1 flex items-start justify-between gap-4">
              <div>
                <h2 className="text-lg font-semibold text-white">Starter Pack</h2>
                <span className="text-xs font-semibold text-accent">Weekly · Cancel anytime</span>
              </div>
              <div className="flex shrink-0 items-baseline gap-2 text-right">
                <span className="text-2xl font-extrabold text-white">$5.99</span>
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
              className="w-full rounded-xl border border-white/15 py-3 text-sm font-semibold text-white transition hover:bg-white/5 disabled:opacity-50"
            >
              {loading === 'starter' ? 'Redirecting...' : 'Get Starter Pack — $5.99/week'}
            </button>
          </div>

          {/* Weekly Pro */}
          <div className={`rounded-2xl border bg-card p-6 ${ringForPlan(selected, 'pro')}`}>
            <div className="mb-4 flex items-start justify-between gap-4">
              <h2 className="text-lg font-semibold text-white">Weekly Pro</h2>
              <div className="shrink-0">
                <span className="text-2xl font-extrabold text-white">$15.99</span>
                <span className="text-xs text-subtext">/week</span>
              </div>
            </div>
            <ul className="mb-5 space-y-2">
              {['300 prompts per week', 'All 4 avatars', '12 character profiles', 'Cancel anytime'].map((f) => (
                <li key={f} className="flex items-center gap-2 text-sm text-subtext">
                  <IconCheck />{f}
                </li>
              ))}
            </ul>
            <button
              type="button"
              disabled={loading !== null || !authReady}
              onClick={() => void checkout('pro')}
              className="w-full rounded-xl border border-white/15 py-3 text-sm font-semibold text-white transition hover:bg-white/5 disabled:opacity-50"
            >
              {loading === 'pro' ? 'Redirecting...' : 'Get Weekly Pro — $15.99/week'}
            </button>
          </div>

          {/* Elite / Monthly */}
          <div className={`relative rounded-2xl border border-accent/30 bg-card p-6 shadow-glow-sm ${ringForPlan(selected, 'elite')}`}>
            <span className="absolute -top-3 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-accent px-4 py-1 text-xs font-bold text-black">
              Best Value
            </span>
            <div className="mb-1 mt-2 flex items-start justify-between gap-4">
              <h2 className="text-lg font-semibold text-white">Elite (Monthly)</h2>
              <div className="shrink-0">
                <span className="text-2xl font-extrabold text-white">$29.99</span>
                <span className="text-xs text-subtext">/mo</span>
              </div>
            </div>
            <p className="mb-4 text-xs font-semibold text-accent">Save $34 vs weekly plan</p>
            <ul className="mb-5 space-y-2">
              {['Unlimited prompts', 'All four avatars + latest model updates', 'Cancel anytime'].map((f) => (
                <li key={f} className="flex items-center gap-2 text-sm text-white">
                  <IconCheck />{f}
                </li>
              ))}
            </ul>
            <button
              type="button"
              disabled={loading !== null || !authReady}
              onClick={() => void checkout('elite')}
              className="w-full rounded-xl bg-accent py-3 text-sm font-bold text-black transition hover:shadow-glow disabled:opacity-50"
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
