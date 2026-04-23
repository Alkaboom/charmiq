'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';

import { useDevPreview } from '@/components/DevPreviewProvider';
import type { PlanTier } from '@/constants/plans';
import { createClient } from '@/lib/supabase/client';
import type { UsageCheckResult } from '@/lib/usage';

const ADMIN_EMAIL = 'redacted@example.invalid';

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

function getAvatarGradient(name: string): string {
  return GRADIENTS[name.charCodeAt(0) % GRADIENTS.length];
}

function barColor(pct: number) {
  if (pct > 0.9) return 'bg-red-500';
  if (pct > 0.7) return 'bg-amber-400';
  return 'bg-accent';
}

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
  if (unlimited) {
    return (
      <div className="space-y-1.5">
        <div className="flex items-center justify-between">
          <span className="text-xs text-subtext">{label}</span>
          <span className="text-xs font-semibold text-accent">∞ Unlimited</span>
        </div>
      </div>
    );
  }

  const max = limit ?? 1;
  const pct = max > 0 ? Math.min(used / max, 1) : 0;

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between">
        <span className="text-xs text-subtext">{label}</span>
        <span className="text-xs font-medium text-white">
          {used} <span className="text-subtext">of</span> {max}
        </span>
      </div>
      <div className="h-2 w-full overflow-hidden rounded-full bg-white/5">
        <div
          className={`h-full rounded-full transition-all ${barColor(pct)}`}
          style={{ width: `${Math.max(pct * 100, 2)}%` }}
        />
      </div>
    </div>
  );
}

export default function SettingsPage() {
  const router = useRouter();
  const supabase = createClient();
  const { overrideUsage, overridePlan } = useDevPreview();
  const [email, setEmail] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [plan, setPlan] = useState<PlanTier>('free');
  const [usage, setUsage] = useState<UsageCheckResult | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);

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
    setIsAdmin(user.email?.toLowerCase() === ADMIN_EMAIL);

    const uRes = await fetch('/api/usage');
    if (uRes.ok) {
      const u = (await uRes.json()) as UsageCheckResult;
      setUsage(u);
      setPlan(u.plan ?? 'free');
    }
  }, [router, supabase]);

  useEffect(() => {
    void load();
  }, [load]);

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
  const isUnlimited = effectivePlan === 'elite' || effectiveUsage?.unlimited === true;
  const responsesUsed = effectiveUsage?.usedToday ?? 0;
  const responsesLimit = effectiveUsage?.dailyLimit ?? null;
  const charsUsed = effectiveUsage?.characterCount ?? 0;
  const charsLimit = effectiveUsage?.characterLimit ?? null;

  const menuRows = [
    {
      label: 'Notifications',
      href: '/settings',
      icon: 'M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9',
    },
    {
      label: 'Help & Support',
      href: '/settings',
      icon: 'M8.228 9c.549-1.165 2.03-2 3.772-2 2.21 0 4 1.343 4 3 0 1.4-1.278 2.575-3.006 2.907-.542.104-.994.54-.994 1.093m0 3h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z',
    },
  ];

  return (
    <div className="min-h-screen bg-background px-4 pb-24 pt-8">
      <div className="mx-auto max-w-xl">
        <Link href="/" className="mb-1 block text-xs text-subtext/60 transition hover:text-subtext">
          ← Back to home
        </Link>
        <h1 className="text-2xl font-bold text-white">Settings</h1>

        {/* Profile section */}
        <div className="mt-8 flex items-center gap-4">
          <div
            className="flex h-14 w-14 items-center justify-center rounded-full text-xl font-bold text-white"
            style={{ background: getAvatarGradient(displayName || 'U') }}
          >
            {displayName[0]?.toUpperCase() ?? 'U'}
          </div>
          <div className="flex-1 min-w-0">
            <p className="truncate text-sm font-semibold text-white">{displayName}</p>
            <p className="truncate text-xs text-subtext">{email}</p>
            <span
              className={`mt-1.5 inline-block rounded-full px-2.5 py-0.5 text-[10px] font-semibold ${planBadgeClasses(effectivePlan)}`}
            >
              {planLabel(effectivePlan)}
            </span>
          </div>
        </div>

        {/* Usage Limits */}
        <div className="mt-8">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-subtext">Usage</h2>
          <div className="mt-3 space-y-5 rounded-2xl border border-white/5 bg-[#13131f] p-5">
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

        {/* Menu rows */}
        <div className="mt-8 space-y-1">
          <h2 className="mb-2 text-xs font-semibold uppercase tracking-wider text-subtext">General</h2>
          {menuRows.map((r) => (
            <Link
              key={r.label}
              href={r.href}
              className="flex items-center gap-3 rounded-xl px-3 py-3.5 transition hover:bg-white/5"
            >
              <svg
                className="h-5 w-5 text-subtext"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={1.5}
              >
                <path strokeLinecap="round" strokeLinejoin="round" d={r.icon} />
              </svg>
              <span className="flex-1 text-sm text-white">{r.label}</span>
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

        {/* Subscription row */}
        <div className="mt-1">
          <Link
            href="/upgrade"
            className="flex items-center gap-3 rounded-xl px-3 py-3.5 transition hover:bg-white/5"
          >
            <svg
              className="h-5 w-5 text-subtext"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={1.5}
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z"
              />
            </svg>
            <span className="flex-1 text-sm text-white">Subscription</span>
            <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${planBadgeClasses(effectivePlan)}`}>
              {planLabel(effectivePlan)}
            </span>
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
        </div>

        {/* Cancellation — email only */}
        <div className="mt-8 rounded-2xl border border-white/10 bg-card p-5">
          <h2 className="text-sm font-semibold text-white">Cancel subscription</h2>
          <p className="mt-3 text-sm leading-relaxed text-subtext">
            To cancel your subscription, email us at:{' '}
            <a href="mailto:charmiq@googlegroups.com" className="text-accent hover:underline">
              charmiq@googlegroups.com
            </a>{' '}
            with the subject line: <span className="text-white/90">Cancel Subscription</span>
            <br />
            <br />
            We will process your cancellation within 2 working days. You keep access until your current
            period ends.
          </p>
          <a
            href={`mailto:charmiq@googlegroups.com?subject=${encodeURIComponent('Cancel Subscription')}&body=${encodeURIComponent(`Hi, I would like to cancel my CharmIQ subscription. My account email is: ${email}`)}`}
            className="mt-4 inline-flex w-full items-center justify-center rounded-xl border border-white/15 bg-background py-3 text-sm font-semibold text-white transition hover:bg-white/5"
          >
            Send cancellation email
          </a>
        </div>

        {/* Updates */}
        <div className="mt-8">
          <h2 className="mb-3 text-xs font-semibold uppercase tracking-wider text-subtext">Updates</h2>
          <div className="mb-3 flex items-center justify-between rounded-xl border border-white/5 bg-card px-4 py-3">
            <span className="text-sm text-white">Version</span>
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
                  <p className="text-sm font-semibold text-white">{item.title}</p>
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
