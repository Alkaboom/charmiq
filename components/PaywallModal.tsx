'use client';

import Link from 'next/link';

type Props = {
  open: boolean;
  onClose: () => void;
};

export function PaywallModal({ open, onClose }: Props) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" role="dialog" aria-modal="true">
      <button type="button" className="absolute inset-0 bg-black/70" aria-label="Close" onClick={onClose} />
      <div className="relative z-10 w-full max-w-md rounded-2xl border border-white/10 bg-[#0a0f0a] p-8">
        <h2 className="text-xl font-bold text-white">Upgrade to Premium</h2>
        <p className="mt-2 text-sm text-subtext">You have used all free generations for today.</p>

        <div className="mt-6 grid grid-cols-2 gap-3">
          {/* Free card */}
          <div className="rounded-2xl border border-white/10 bg-card p-4">
            <p className="text-xs font-semibold text-subtext">Free</p>
            <p className="mt-1 text-2xl font-bold text-white">$0</p>
            <ul className="mt-4 space-y-2 text-xs text-subtext">
              <li>5 responses/day</li>
              <li>2 profiles</li>
              <li>3 avatars</li>
            </ul>
          </div>
          {/* Premium card */}
          <div className="rounded-2xl border border-accent/30 bg-accent/5 p-4">
            <p className="text-xs font-semibold text-accent">Premium</p>
            <p className="mt-1 text-2xl font-bold text-white">$9.99<span className="text-xs font-normal text-subtext">/mo</span></p>
            <ul className="mt-4 space-y-2 text-xs text-subtext">
              <li className="text-white">Unlimited responses</li>
              <li className="text-white">Unlimited profiles</li>
              <li className="text-white">All avatars</li>
            </ul>
          </div>
        </div>

        <Link
          href="/upgrade"
          className="mt-6 block w-full rounded-xl bg-accent py-3 text-center text-sm font-bold text-black transition hover:shadow-glow"
        >
          Subscribe
        </Link>
        <button type="button" onClick={onClose} className="mt-3 w-full text-center text-xs text-subtext hover:text-white">
          Restore purchases
        </button>
      </div>
    </div>
  );
}
