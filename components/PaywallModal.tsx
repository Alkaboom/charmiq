'use client';

import { useRouter } from 'next/navigation';

type Props = {
  open: boolean;
  onClose: () => void;
  isFreeUser?: boolean;
};

export function PaywallModal({ open, onClose, isFreeUser }: Props) {
  const router = useRouter();

  if (!open) return null;

  return (
    <div 
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 p-4 sm:items-center" 
      role="dialog" 
      aria-modal="true"
      aria-labelledby="paywall-title"
    >
      <div className="w-full max-w-sm rounded-2xl border border-violet/30 bg-card p-6 shadow-xl">
        <h2 id="paywall-title" className="text-lg font-semibold text-white">
          {isFreeUser ? "You don't have a subscription" : "You're out of prompts"}
        </h2>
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
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-white/15 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-white/5"
          >
            Maybe Later
          </button>
        </div>
      </div>
    </div>
  );
}
