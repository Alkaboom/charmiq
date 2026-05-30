'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';

import { ThemePicker } from '@/components/ThemePicker';
import { ANALYTICS_EVENTS } from '@/lib/analytics-events';
import { trackClientEvent } from '@/lib/analytics-client';
import { useDevPreview } from '@/components/DevPreviewProvider';
import type { PlanTier } from '@/constants/plans';
import { createClient } from '@/lib/supabase/client';
import { useTheme } from '@/lib/theme-context';
import type { UsageCheckResult } from '@/lib/usage-core';

function planLabel(plan: PlanTier) {
  if (plan === 'elite') return 'Elite';
  if (plan === 'pro') return 'Pro';
  if (plan === 'starter') return 'Starter';
  return 'Included';
}

function planBadgeClasses(plan: PlanTier) {
  if (plan === 'elite') return 'bg-violet/10 text-violet';
  if (plan === 'pro') return 'bg-violet/10 text-violet';
  if (plan === 'starter') return 'bg-violet/10 text-violet';
  return 'bg-white/5 text-subtext';
}

const GRADIENTS = [
  'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
  'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)',
  'linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)',
  'linear-gradient(135deg, #43e97b 0%, #38f9d7 100%)',
  'linear-gradient(135deg, #fa709a 0%, #fee140 100%)',
  'linear-gradient(135deg, #a18cd1 0%, #fbc2eb 100%)',
  'linear-gradient(135deg, #ffecd2 0%, #fcb69f 100%)',
  'linear-gradient(135deg, #ff9a9e 0%, #fecfef 100%)',
];

const EMOJI_AVATARS = [
  '😎', '🔥', '💀', '👑', '⚡', '🦁', '🐺', '🎯',
  '💎', '🚀', '🌙', '⭐', '💪', '🎭', '🦋', '🌊',
  '🏆', '💫', '🐉', '🦅', '🌺', '🎸', '🤠', '🥷',
  '🐻', '🦊', '🐯', '🦄', '🐸', '🤖', '👾', '🎃',
];

function getAvatarGradient(name: string): string {
  return GRADIENTS[name.charCodeAt(0) % GRADIENTS.length];
}

function barColor(pct: number) {
  if (pct > 0.9) return 'bg-red-500';
  if (pct > 0.7) return 'bg-amber-400';
  return 'bg-accent';
}

/** Visual scale for unlimited plans (bar fill only — not a hard cap). */
const UNLIMITED_BAR_SCALE = 60;

function UsageBar({
  label,
  used,
  limit,
  unlimited,
}: {
  label: string;
  used: number;
  limit: number | null;
  unlimited: boolean;
}) {
  const trackClass = 'h-2.5 w-full overflow-hidden rounded-full bg-[color:var(--dr-track)]';

  if (unlimited) {
    const pct = Math.min(used / UNLIMITED_BAR_SCALE, 1);
    const fillWidth = used > 0 ? Math.max(pct * 100, 6) : 0;

    return (
      <div className="space-y-2">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs text-subtext">{label}</span>
          <span className="text-xs font-medium text-foreground">
            <span className="font-semibold tabular-nums">{used}</span>
            <span className="text-subtext"> today</span>
            <span className="mx-1 text-subtext">·</span>
            <span className="font-semibold text-[color:var(--theme-accent)]">Unlimited</span>
          </span>
        </div>
        <div className={trackClass}>
          <div
            className="h-full rounded-full bg-[color:var(--theme-accent)] transition-all duration-500"
            style={{ width: `${fillWidth}%` }}
          />
        </div>
      </div>
    );
  }

  // If limit is 0 (free tier), show "0 / 0" explicitly
  if (limit === 0) {
    return (
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-xs text-subtext">{label}</span>
          <span className="text-xs font-medium text-foreground">
            {used} <span className="text-subtext">/</span> {limit}
          </span>
        </div>
        <div className={trackClass}>
          <div className="h-full rounded-full bg-red-500/80" style={{ width: '0%' }} />
        </div>
      </div>
    );
  }

  const max = limit ?? 1;
  const pct = max > 0 ? Math.min(used / max, 1) : 0;

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <span className="text-xs text-subtext">{label}</span>
        <span className="text-xs font-medium text-foreground">
          {used} <span className="text-subtext">/</span> {max}
        </span>
      </div>
      <div className={trackClass}>
        <div
          className={`h-full rounded-full transition-all duration-500 ${barColor(pct)}`}
          style={{ width: `${Math.max(pct * 100, used > 0 ? 4 : 0)}%` }}
        />
      </div>
    </div>
  );
}

export default function SettingsPage() {
  const router = useRouter();
  const supabase = createClient();
  const { theme } = useTheme();
  const isLightTheme = theme.appBackground === '#FFFFFF';
  const inputSurfaceStyle = {
    backgroundColor: theme.inputBackground,
    color: theme.textColor,
    borderColor: isLightTheme ? 'rgba(0,0,0,0.12)' : 'rgba(255,255,255,0.1)',
  } as const;
  const { overrideUsage, overridePlan } = useDevPreview();
  const [email, setEmail] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [plan, setPlan] = useState<PlanTier>('free');
  const [usage, setUsage] = useState<UsageCheckResult | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);

  const [subLoaded, setSubLoaded] = useState(false);
  const [hasStripeSubscription, setHasStripeSubscription] = useState(false);
  const [dbSubStatus, setDbSubStatus] = useState<string | null>(null);
  const [cancelAtPeriodEnd, setCancelAtPeriodEnd] = useState(false);
  const [periodEnd, setPeriodEnd] = useState<string | null>(null);
  const [cancelModalOpen, setCancelModalOpen] = useState(false);
  const [cancelLoading, setCancelLoading] = useState(false);
  const [resumeLoading, setResumeLoading] = useState(false);
  const [cancelSuccess, setCancelSuccess] = useState<string | null>(null);
  const [cancelError, setCancelError] = useState<string | null>(null);

  // Profile edit
  const [avatarEmoji, setAvatarEmoji] = useState<string | null>(null);
  const [profileModalOpen, setProfileModalOpen] = useState(false);
  const [editName, setEditName] = useState('');
  const [editEmoji, setEditEmoji] = useState<string | null>(null);
  const [pwCurrent, setPwCurrent] = useState('');
  const [pwNew, setPwNew] = useState('');
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileError, setProfileError] = useState<string | null>(null);
  const [pwSaved, setPwSaved] = useState(false);

  const load = useCallback(async () => {
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      router.replace('/login');
      return;
    }
    setEmail(user.email ?? '');
    setDisplayName(
      user.user_metadata?.full_name ?? user.user_metadata?.name ?? user.email?.split('@')[0] ?? 'User'
    );
    const emoji = user.user_metadata?.avatar_emoji as string | undefined;
    if (emoji) setAvatarEmoji(emoji);

    const uRes = await fetch('/api/usage');
    if (uRes.ok) {
      const u = (await uRes.json()) as UsageCheckResult;
      setUsage(u);
      setPlan(u.plan ?? 'free');
      // Use server-provided isAdmin flag instead of client-side email check
      setIsAdmin(u.isAdmin ?? false);
    }
  }, [router, supabase]);

  useEffect(() => {
    void load();
  }, [load]);

  const loadSubscriptionState = useCallback(async () => {
    setCancelError(null);
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) {
        setDbSubStatus(null);
        setSubLoaded(true);
        return;
      }
      const [{ data: subRow }, res] = await Promise.all([
        supabase
          .from('subscriptions')
          .select('status')
          .eq('user_id', user.id)
          .maybeSingle(),
        fetch('/api/stripe/cancel'),
      ]);
      setDbSubStatus((subRow as { status?: string | null } | null)?.status ?? null);
      const data = (await res.json()) as {
        hasSubscription?: boolean;
        cancelAtPeriodEnd?: boolean;
        currentPeriodEnd?: string | null;
        error?: string;
      };
      if (!res.ok) {
        setHasStripeSubscription(false);
        setSubLoaded(true);
        return;
      }
      setHasStripeSubscription(!!data.hasSubscription);
      setCancelAtPeriodEnd(!!data.cancelAtPeriodEnd);
      setPeriodEnd(data.currentPeriodEnd ?? null);
    } catch {
      setHasStripeSubscription(false);
      setDbSubStatus(null);
    } finally {
      setSubLoaded(true);
    }
  }, [supabase]);

  useEffect(() => {
    void loadSubscriptionState();
  }, [loadSubscriptionState]);

  async function confirmCancel() {
    setCancelLoading(true);
    setCancelError(null);
    setCancelSuccess(null);
    try {
      const res = await fetch('/api/stripe/cancel', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({}),
      });
      const data = (await res.json()) as {
        success?: boolean;
        message?: string;
        currentPeriodEnd?: string | null;
        error?: string;
      };
      if (!res.ok) {
        setCancelError(data.error ?? 'Something went wrong. Please try again.');
        return;
      }
      if (data.success) {
        const end = data.currentPeriodEnd;
        if (end) {
          const d = new Date(end);
          const label = d.toLocaleDateString(undefined, {
            weekday: 'long',
            year: 'numeric',
            month: 'long',
            day: 'numeric',
          });
          setCancelSuccess(`Subscription cancelled. Access until ${label}.`);
          setPeriodEnd(end);
        } else {
          setCancelSuccess(
            data.message ?? 'Subscription cancelled. You keep access until your current period ends.',
          );
        }
        setCancelAtPeriodEnd(true);
        setHasStripeSubscription(true);
        setCancelModalOpen(false);
        setTimeout(() => {
          void (async () => {
            const { error: so } = await supabase.auth.signOut();
            if (so) {
              toast.error(so.message);
              return;
            }
            router.replace('/');
            router.refresh();
          })();
        }, 2000);
      } else {
        setCancelModalOpen(false);
      }
    } catch {
      setCancelError('Something went wrong. Please try again.');
    } finally {
      setCancelLoading(false);
    }
  }

  async function resumeSubscription() {
    setResumeLoading(true);
    setCancelError(null);
    setCancelSuccess(null);
    try {
      const res = await fetch('/api/stripe/cancel', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ resume: true }),
      });
      const data = (await res.json()) as {
        success?: boolean;
        error?: string;
        message?: string;
        currentPeriodEnd?: string | null;
      };
      if (!res.ok) {
        setCancelError('Something went wrong. Please try again.');
        return;
      }
      if (data.success) {
        setCancelSuccess(data.message ?? 'Your subscription will continue.');
        setCancelAtPeriodEnd(false);
        if (data.currentPeriodEnd) setPeriodEnd(data.currentPeriodEnd);
        void loadSubscriptionState();
      }
    } catch {
      setCancelError('Something went wrong. Please try again.');
    } finally {
      setResumeLoading(false);
    }
  }

  async function saveProfile() {
    setProfileSaving(true);
    setProfileError(null);
    setPwSaved(false);
    try {
      // If changing password, verify current password first
      if (pwNew.trim()) {
        if (!pwCurrent.trim()) {
          setProfileError('Please enter your current password first.');
          return;
        }
        const { error: reAuthError } = await supabase.auth.signInWithPassword({
          email,
          password: pwCurrent.trim(),
        });
        if (reAuthError) {
          setProfileError('Current password is incorrect.');
          return;
        }
      }

      const meta: Record<string, string> = { full_name: editName.trim() || displayName };
      if (editEmoji) meta.avatar_emoji = editEmoji;
      const updates: Parameters<typeof supabase.auth.updateUser>[0] = { data: meta };
      if (pwNew.trim()) updates.password = pwNew.trim();
      const { error } = await supabase.auth.updateUser(updates);
      if (error) { setProfileError(error.message); return; }
      if (editName.trim()) setDisplayName(editName.trim());
      if (editEmoji) setAvatarEmoji(editEmoji);
      if (pwNew.trim()) setPwSaved(true);
      setPwCurrent('');
      setPwNew('');
      setProfileModalOpen(false);
    } catch {
      setProfileError('Something went wrong. Please try again.');
    } finally {
      setProfileSaving(false);
    }
  }

  async function signOut() {
    const { error } = await supabase.auth.signOut();
    if (error) {
      toast.error(error.message);
      return;
    }
    router.replace('/');
    router.refresh();
  }

  const effectiveUsage = overrideUsage(usage);
  const effectivePlan = overridePlan(plan);
  const nextBillingLabel =
    periodEnd != null
      ? new Date(periodEnd).toLocaleDateString(undefined, {
          weekday: 'long',
          year: 'numeric',
          month: 'long',
          day: 'numeric',
        })
      : null;

  const hasVisibleSubscriptionDetails =
    hasStripeSubscription ||
    effectivePlan !== 'free' ||
    cancelAtPeriodEnd ||
    dbSubStatus === 'active' ||
    dbSubStatus === 'trialing' ||
    dbSubStatus === 'cancelled' ||
    dbSubStatus === 'canceled';

  const subscriptionStatusDisplay = (() => {
    if (cancelAtPeriodEnd) return 'Cancelling';
    if (dbSubStatus === 'trialing') return 'Trial';
    if (dbSubStatus === 'cancelled' || dbSubStatus === 'canceled') return 'Cancelled';
    if (hasStripeSubscription || dbSubStatus === 'active' || effectivePlan !== 'free') return 'Active';
    return '—';
  })();

  const isUnlimited = effectivePlan === 'elite' || effectiveUsage?.unlimited === true;
  const responsesUsed = effectiveUsage?.usedToday ?? 0;
  // For free users (plan === 'free'), always show 0 limit
  const responsesLimit = effectivePlan === 'free' ? 0 : (effectiveUsage?.dailyLimit ?? null);
  const charsUsed = effectiveUsage?.characterCount ?? 0;
  // For free users (plan === 'free'), always show 0 limit
  const charsLimit = effectivePlan === 'free' ? 0 : (effectiveUsage?.characterLimit ?? null);

  const menuRows: { label: string; href: string; icon: string; tone?: 'admin'; onClick?: () => void }[] = [
    {
      label: 'Help & Support',
      href: '/help',
      icon: 'M8.228 9c.549-1.165 2.03-2 3.772-2 2.21 0 4 1.343 4 3 0 1.4-1.278 2.575-3.006 2.907-.542.104-.994.54-.994 1.093m0 3h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z',
    },
  ];

  if (isAdmin) {
    menuRows.unshift({
      label: 'Admin Panel',
      href: '/admin',
      icon: 'M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z',
      tone: 'admin',
      onClick: () => trackClientEvent(ANALYTICS_EVENTS.settingsAdminClick),
    });
  }

  return (
    <div className="min-h-screen bg-background px-4 pb-24 pt-8">
      {/* ── Profile edit modal ── */}
      {profileModalOpen ? (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 p-4 sm:items-center"
          role="dialog"
          aria-modal="true"
          aria-labelledby="profile-edit-title"
        >
          <div className="flex w-full max-w-sm flex-col rounded-2xl border border-white/10 bg-card shadow-xl" style={{ maxHeight: '90dvh' }}>
            {/* sticky header */}
            <div className="flex shrink-0 items-center justify-between border-b border-white/5 px-6 py-4">
              <h2 id="profile-edit-title" className="font-display text-base font-semibold text-foreground">Edit Profile</h2>
              <button
                type="button"
                onClick={() => { setProfileModalOpen(false); setProfileError(null); setPwCurrent(''); setPwNew(''); }}
                className={`rounded-full p-1.5 text-subtext transition hover:bg-white/10 ${isLightTheme ? 'hover:text-foreground' : 'hover:text-white'}`}
              >
                <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            {/* scrollable body */}
            <div className="overflow-y-auto px-6 py-5">
              {/* Current avatar preview */}
              <div className="mb-4 flex justify-center">
                {editEmoji ?? avatarEmoji ? (
                  <div className="flex h-16 w-16 items-center justify-center rounded-full bg-white/5 text-4xl">
                    {editEmoji ?? avatarEmoji}
                  </div>
                ) : (
                  <div
                    className="flex h-16 w-16 items-center justify-center rounded-full text-2xl font-bold text-white"
                    style={{ background: getAvatarGradient(displayName || 'U') }}
                  >
                    {displayName[0]?.toUpperCase() ?? 'U'}
                  </div>
                )}
              </div>

              {/* Emoji picker */}
              <p className="mb-2 text-xs font-medium text-subtext">Choose avatar</p>
              <div className="mb-5 grid grid-cols-8 gap-1.5">
                {EMOJI_AVATARS.map((e) => (
                  <button
                    key={e}
                    type="button"
                    onClick={() => setEditEmoji(e)}
                    className={`rounded-lg py-1 text-xl transition ${
                      (editEmoji ?? avatarEmoji) === e
                        ? 'bg-accent/20 ring-1 ring-accent'
                        : 'hover:bg-white/5'
                    }`}
                  >
                    {e}
                  </button>
                ))}
              </div>

              {/* Display name */}
              <label className="mb-1 block text-xs font-medium text-subtext" htmlFor="edit-name">
                Display name
              </label>
              <input
                id="edit-name"
                type="text"
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
                placeholder={displayName}
                style={inputSurfaceStyle}
                className="mb-5 w-full rounded-xl border px-3 py-2.5 text-sm outline-none transition placeholder:text-subtext/40 focus:border-[color:var(--theme-accent)] focus:ring-1 focus:ring-[color:rgba(124,58,237,0.25)]"
              />

              {/* Password change */}
              <p className="mb-2 text-xs font-medium text-subtext">Change password <span className="text-subtext/40">(optional)</span></p>
              <label className="mb-1 block text-[11px] text-subtext/60" htmlFor="edit-pw-current">
                Current password
              </label>
              <input
                id="edit-pw-current"
                type="password"
                value={pwCurrent}
                onChange={(e) => setPwCurrent(e.target.value)}
                placeholder="••••••••"
                style={inputSurfaceStyle}
                className="mb-3 w-full rounded-xl border px-3 py-2.5 text-sm outline-none transition placeholder:text-subtext/40 focus:border-[color:var(--theme-accent)] focus:ring-1 focus:ring-[color:rgba(124,58,237,0.25)]"
              />
              <label className="mb-1 block text-[11px] text-subtext/60" htmlFor="edit-pw-new">
                New password
              </label>
              <input
                id="edit-pw-new"
                type="password"
                value={pwNew}
                onChange={(e) => setPwNew(e.target.value)}
                placeholder="••••••••"
                style={inputSurfaceStyle}
                className="mb-2 w-full rounded-xl border px-3 py-2.5 text-sm outline-none transition placeholder:text-subtext/40 focus:border-[color:var(--theme-accent)] focus:ring-1 focus:ring-[color:rgba(124,58,237,0.25)]"
              />

              {profileError ? <p className="mt-2 text-sm text-red-400">{profileError}</p> : null}
            </div>

            {/* sticky footer with save button */}
            <div className="shrink-0 border-t border-white/5 px-6 py-4">
              <button
                type="button"
                disabled={profileSaving}
                onClick={() => void saveProfile()}
                className="w-full rounded-xl bg-accent py-3 text-sm font-bold text-black transition hover:brightness-110 disabled:opacity-50"
              >
                {profileSaving ? 'Saving…' : 'Save changes'}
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
          aria-labelledby="cancel-sub-title"
        >
          <div className="w-full max-w-sm rounded-2xl border border-white/10 bg-card p-6 shadow-xl">
            <div className="flex items-start justify-between gap-3">
              <h2 id="cancel-sub-title" className="font-display text-lg font-semibold text-foreground">
                Cancel subscription?
              </h2>
              <button
                type="button"
                onClick={() => setCancelModalOpen(false)}
                className={`shrink-0 rounded-full p-1.5 text-subtext transition hover:bg-white/10 ${isLightTheme ? 'hover:text-foreground' : 'hover:text-white'}`}
              >
                <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            <p className="mt-2 text-sm text-subtext">
              You keep access until {nextBillingLabel ?? 'the end of your current billing period'}. No refunds.
            </p>
            {cancelError ? <p className="mt-3 text-sm text-red-400">{cancelError}</p> : null}
            <div className="mt-6 flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:justify-end">
              <button
                type="button"
                onClick={() => setCancelModalOpen(false)}
                className="rounded-xl bg-accent px-4 py-2.5 text-sm font-bold text-black transition hover:brightness-110"
              >
                Keep Subscription
              </button>
              <button
                type="button"
                disabled={cancelLoading}
                onClick={() => void confirmCancel()}
                className="rounded-xl border border-red-500/40 bg-red-500/10 px-4 py-2.5 text-sm font-medium text-red-200 transition hover:bg-red-500/20 disabled:opacity-50"
              >
                {cancelLoading ? 'Cancelling…' : 'Yes, Cancel'}
              </button>
            </div>
          </div>
        </div>
      ) : null}

      <div className="mx-auto max-w-xl">
        <Link href="/" className="mb-1 block text-xs text-subtext/60 transition hover:text-subtext">
          ← Back to home
        </Link>
        <h1 className="font-display text-2xl font-semibold tracking-tight text-foreground">Settings</h1>

        {/* Profile section — tap to edit */}
        <button
          type="button"
          onClick={() => {
            setEditName(displayName);
            setEditEmoji(avatarEmoji);
            setPwNew('');
            setProfileError(null);
            setPwSaved(false);
            setProfileModalOpen(true);
          }}
          className="mt-8 flex w-full items-center gap-4 rounded-2xl p-3 text-left transition hover:bg-white/5"
        >
          {avatarEmoji ? (
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-white/5 text-3xl">
              {avatarEmoji}
            </div>
          ) : (
            <div
              className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full text-xl font-bold text-white"
              style={{ background: getAvatarGradient(displayName || 'U') }}
            >
              {displayName[0]?.toUpperCase() ?? 'U'}
            </div>
          )}
          <div className="flex-1 min-w-0">
            <p className="truncate text-sm font-semibold text-foreground">{displayName}</p>
            <p className="truncate text-xs text-subtext">{email}</p>
            <span
              className={`mt-1.5 inline-block rounded-full px-2.5 py-0.5 text-[10px] font-semibold ${planBadgeClasses(effectivePlan)}`}
            >
              {planLabel(effectivePlan)}
            </span>
          </div>
          <svg className="h-4 w-4 shrink-0 text-subtext" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
          </svg>
        </button>
        {pwSaved ? (
          <p className="mt-1 text-center text-xs text-emerald-400">Password updated.</p>
        ) : null}

        {/* Usage Limits */}
        <div className="mt-8">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-subtext">Usage</h2>
          <div className={`mt-3 space-y-5 rounded-2xl border p-5 ${isLightTheme ? 'border-black/10 bg-card' : 'border-white/5 bg-card'}`}>
            <UsageBar
              label="Daily Responses"
              used={responsesUsed}
              limit={responsesLimit}
              unlimited={isUnlimited || effectiveUsage?.unlimited === true}
            />
            <UsageBar
              label="Training Slots"
              used={charsUsed}
              limit={charsLimit}
              unlimited={isUnlimited || charsLimit === null}
            />
          </div>

          {effectivePlan === 'free' && !isAdmin ? (
            <Link
              href="/upgrade"
              className="mt-4 block w-full rounded-xl bg-accent py-3 text-center text-sm font-bold text-black transition hover:shadow-glow"
            >
              Upgrade for more
            </Link>
          ) : null}

        </div>

        <ThemePicker />

        {/* Menu rows */}
        <div className="mt-8 space-y-1">
          <h2 className="mb-2 text-xs font-semibold uppercase tracking-wider text-subtext">General</h2>
          {menuRows.map((r) => (
            <Link
              key={r.label}
              href={r.href}
              onClick={r.onClick}
              className={`flex items-center gap-3 rounded-xl px-3 py-3.5 transition ${
                r.tone === 'admin' ? 'bg-violet/10 hover:bg-violet/15' : 'hover:bg-white/5'
              }`}
            >
              <svg
                className={`h-5 w-5 ${r.tone === 'admin' ? 'text-violet' : 'text-subtext'}`}
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={1.5}
              >
                <path strokeLinecap="round" strokeLinejoin="round" d={r.icon} />
              </svg>
              <span className={`flex-1 text-sm ${r.tone === 'admin' ? 'font-semibold text-violet' : 'text-foreground'}`}>{r.label}</span>
              <svg
                className="h-4 w-4 text-subtext"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={2}
              >
                <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
              </svg>
            </Link>
          ))}
        </div>

        {/* Subscription — always visible */}
        <div className="mt-8">
          <h2 className="mb-2 text-xs font-semibold uppercase tracking-wider text-subtext">Subscription</h2>
          <div className="rounded-2xl border border-white/10 bg-card p-5">
            {!subLoaded ? (
              <p className="text-center text-sm text-subtext/60">Loading…</p>
            ) : !hasVisibleSubscriptionDetails ? (
              <div className="text-center">
                <p className="text-sm text-subtext">No active subscription</p>
                <Link
                  href="/upgrade"
                  className="mt-3 inline-block text-sm font-semibold text-accent underline-offset-2 transition hover:underline"
                >
                  View plans
                </Link>
              </div>
            ) : (
            <div className="space-y-3 text-sm">
              <div className="flex items-center justify-between gap-4 border-b border-white/5 pb-3">
                <span className="text-subtext">Current plan</span>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${planBadgeClasses(effectivePlan)}`}
                >
                  {planLabel(effectivePlan)}
                </span>
              </div>
              <div className="flex items-center justify-between gap-4 border-b border-white/5 pb-3">
                <span className="text-subtext">Status</span>
                <span className="font-semibold text-foreground">{subscriptionStatusDisplay}</span>
              </div>
              {nextBillingLabel && hasStripeSubscription ? (
                <div className="flex items-center justify-between gap-4">
                  <span className="text-subtext">
                    {cancelAtPeriodEnd ? 'Access until' : 'Next billing date'}
                  </span>
                  <span className="text-right font-semibold text-foreground">{nextBillingLabel}</span>
                </div>
              ) : null}
            </div>
            )}

            {hasVisibleSubscriptionDetails ? (
              <>
                {cancelSuccess ? (
                  <p className="mt-4 text-sm text-emerald-400/95">{cancelSuccess}</p>
                ) : null}

                {subLoaded ? (
                  cancelAtPeriodEnd ? (
                    <div className="mt-5 flex flex-col gap-2 sm:flex-row">
                      <button
                        type="button"
                        disabled
                        className="w-full rounded-xl border border-white/10 bg-white/5 py-2.5 text-sm font-medium text-subtext"
                      >
                        Cancellation pending
                      </button>
                      <button
                        type="button"
                        disabled={resumeLoading}
                        onClick={() => void resumeSubscription()}
                        className="w-full rounded-xl bg-accent py-2.5 text-sm font-bold text-black transition hover:brightness-110 disabled:opacity-50"
                      >
                        {resumeLoading ? 'Working…' : 'Renew subscription'}
                      </button>
                    </div>
                  ) : (
                    <div className="mt-5 flex gap-3">
                      <Link
                        href="/upgrade"
                        className={`rounded-xl border px-4 py-2 text-sm transition hover:bg-black/[0.04] ${isLightTheme ? 'border-black/15 text-foreground' : 'border-white/20 text-white hover:bg-white/5'}`}
                      >
                        Manage Plan
                      </Link>
                    </div>
                  )
                ) : null}
              </>
            ) : null}
          </div>
        </div>

        {/* Updates */}
        <div className="mt-8">
          <h2 className="mb-3 text-xs font-semibold uppercase tracking-wider text-subtext">Updates</h2>
          <div className="mb-3 flex items-center justify-between rounded-xl border border-white/5 bg-card px-4 py-3">
            <span className="text-sm text-foreground">Version</span>
            <span className="text-xs font-semibold text-accent">v1.0.0 — Current</span>
          </div>
          <p className="mb-3 text-xs text-subtext">Coming soon</p>
          <div className="space-y-2.5">
            {([
              {
                title: 'Icebreaker',
                desc: 'Restart cold conversations with AI-generated openers based on your chat history',
                status: 'In Development' as const,
              },
              {
                title: 'Smart Prompts',
                desc: 'Context-aware reply suggestions that adapt to conversation tone',
                status: 'Planned' as const,
              },
              {
                title: 'Enhanced Pickup Lines',
                desc: 'Multi-photo analysis for deeper personalised openers',
                status: 'Planned' as const,
              },
              {
                title: 'Vibe Check',
                desc: 'Paste a conversation and get a full analysis of her interest level',
                status: 'Planned' as const,
              },
            ] as { title: string; desc: string; status: 'In Development' | 'Planned' }[]).map((item) => (
              <div
                key={item.title}
                className="rounded-xl border-l-2 bg-card px-4 py-3.5"
                style={{ borderLeftColor: item.status === 'In Development' ? '#facc15' : '#444' }}
              >
                <div className="flex items-start justify-between gap-2">
                  <p className="text-sm font-semibold text-foreground">{item.title}</p>
                  <span
                    className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                      item.status === 'In Development'
                        ? 'bg-amber-400/15 text-amber-400'
                        : 'bg-white/5 text-subtext'
                    }`}
                  >
                    {item.status}
                  </span>
                </div>
                <p className="mt-1 text-xs text-subtext">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Sign out */}
        <button
          type="button"
          onClick={() => void signOut()}
          className="mt-6 flex w-full items-center gap-3 rounded-xl px-3 py-3.5 text-red-400 transition hover:bg-red-500/10"
        >
          <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1"
            />
          </svg>
          <span className="text-sm">Sign out</span>
        </button>

        {/* Legal links */}
        <div className="mt-8 flex items-center justify-center gap-4 pb-2">
          <Link href="/privacy" className="text-xs text-subtext/50 transition hover:text-subtext">
            Privacy
          </Link>
          <span className="text-subtext/20">·</span>
          <Link href="/terms" className="text-xs text-subtext/50 transition hover:text-subtext">
            Terms
          </Link>
        </div>
      </div>
    </div>
  );
}
