'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useRef } from 'react';

import { phCapture } from '@/lib/posthog-client';

type Props = {
  open: boolean;
  onClose: () => void;
  isFreeUser?: boolean;
  /** When true, hide dismiss — user must subscribe or leave. */
  requireSubscription?: boolean;
};

export function PaywallModal({ open, onClose, isFreeUser, requireSubscription }: Props) {
  const router = useRouter();
  const mustSubscribe = requireSubscription ?? isFreeUser;
  const viewedRef = useRef(false);

  useEffect(() => {
    if (!open || viewedRef.current) return;
    viewedRef.current = true;
    phCapture('paywall_viewed', { is_free_user: Boolean(isFreeUser) });
  }, [open, isFreeUser]);

  if (!open) return null;

  return (
    <div 
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 p-4 sm:items-center" 
      role="dialog" 
      aria-modal="true"
      aria-labelledby="paywall-title"
    >
      <div className="w-full max-w-sm rounded-2xl border border-violet/30 bg-card p-6 shadow-xl">
        <div className="flex items-start justify-between gap-3">
          <h2 id="paywall-title" className="font-display text-lg font-semibold text-white">
            {isFreeUser ? "You don't have a subscription" : "You're out of prompts"}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="shrink-0 rounded-full p-1.5 text-subtext transition hover:bg-white/10 hover:text-white"
            aria-label="Close"
          >
            <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
        <p className="mt-2 text-sm text-subtext">
          {isFreeUser 
            ? "Subscribe to start generating and unlock all features."
            : "Upgrade your plan to keep generating."}
        </p>
        <div className="mt-6 flex flex-col gap-2">
          <button
            type="button"
            onClick={() => router.push('/upgrade')}
            className="rounded-xl bg-accent px-4 py-2.5 text-sm font-bold text-black transition hover:brightness-110"
          >
            {isFreeUser ? "Subscribe Now" : "View Plans"}
          </button>
          {!mustSubscribe ? (
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-white/15 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-white/5"
            >
              Maybe Later
            </button>
          ) : null}
        </div>
      </div>
    </div>
  );
}
