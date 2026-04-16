'use client';

import Link from 'next/link';
import { useState } from 'react';
import { toast } from 'sonner';

export default function UpgradePage() {
  const [loading, setLoading] = useState<'pro' | 'elite' | null>(null);

  async function checkout(plan: 'pro' | 'elite') {
    setLoading(plan);
    try {
      const res = await fetch('/api/stripe/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ plan }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error ?? 'Checkout failed');
      }
      if (data.url) {
        window.location.href = data.url as string;
      }
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Error');
    } finally {
      setLoading(null);
    }
  }

  async function restore() {
    try {
      const res = await fetch('/api/stripe/portal', { method: 'POST' });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error ?? 'Could not open billing portal');
      }
      if (data.url) {
        window.location.href = data.url as string;
      }
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Error');
    }
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-background px-4 pb-24 pt-16">
      <div className="mx-auto w-full max-w-md text-center">
        <Link href="/dashboard" className="text-sm text-subtext hover:text-white">
          ← Back
        </Link>

        <h1 className="mt-10 text-3xl font-bold leading-tight text-white">
          She replied.<br />Don&apos;t leave her waiting.
        </h1>
        <p className="mt-3 text-sm text-subtext">
          Upgrade now and never miss a moment.
        </p>

        <div className="mt-10 space-y-4">
          {/* Pro card */}
          <div className="rounded-2xl border border-white/10 bg-card p-6 text-left">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold text-white">Pro</h2>
              <span className="text-xl font-bold text-white">
                £19.99<span className="text-xs font-normal text-subtext">/mo</span>
              </span>
            </div>
            <ul className="mt-4 space-y-2 text-sm text-subtext">
              <li className="flex items-center gap-2">
                <span className="text-accent">✓</span> 40 responses per day
              </li>
              <li className="flex items-center gap-2">
                <span className="text-accent">✓</span> 8 character profiles
              </li>
              <li className="flex items-center gap-2">
                <span className="text-accent">✓</span> All avatar coaches
              </li>
            </ul>
            <button
              type="button"
              disabled={loading !== null}
              onClick={() => void checkout('pro')}
              className="mt-5 w-full rounded-xl border border-accent/30 bg-accent/10 py-3 text-sm font-semibold text-accent transition hover:bg-accent/20 disabled:opacity-50"
            >
              {loading === 'pro' ? 'Redirecting...' : 'Subscribe to Pro'}
            </button>
          </div>

          {/* Elite card */}
          <div className="relative rounded-2xl border border-accent/30 bg-card p-6 text-left shadow-glow-sm">
            <span className="absolute -top-3 left-1/2 -translate-x-1/2 rounded-full bg-accent px-4 py-1 text-xs font-bold text-black">
              Most Popular
            </span>
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold text-white">Elite</h2>
              <span className="text-xl font-bold text-white">
                £29.99<span className="text-xs font-normal text-subtext">/mo</span>
              </span>
            </div>
            <ul className="mt-4 space-y-2 text-sm text-subtext">
              <li className="flex items-center gap-2 text-white">
                <span className="text-accent">✓</span> Unlimited responses
              </li>
              <li className="flex items-center gap-2 text-white">
                <span className="text-accent">✓</span> Unlimited character profiles
              </li>
              <li className="flex items-center gap-2 text-white">
                <span className="text-accent">✓</span> Priority AI responses
              </li>
            </ul>
            <button
              type="button"
              disabled={loading !== null}
              onClick={() => void checkout('elite')}
              className="mt-5 w-full rounded-xl bg-accent py-3 text-sm font-bold text-black transition hover:shadow-glow disabled:opacity-50"
            >
              {loading === 'elite' ? 'Redirecting...' : 'Subscribe to Elite'}
            </button>
          </div>
        </div>

        <p className="mt-6 text-xs text-subtext/60">Cancel anytime. No contracts.</p>

        <button
          type="button"
          onClick={() => void restore()}
          className="mt-4 text-sm text-subtext underline hover:text-white"
        >
          Restore purchase
        </button>
      </div>
    </div>
  );
}
