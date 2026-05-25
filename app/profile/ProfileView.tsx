'use client';

import Link from 'next/link';

export default function ProfileView() {
  return (
    <div className="min-h-screen bg-background px-4 pb-24 pt-8">
      <div className="mx-auto max-w-md text-center">
        <h1 className="font-display text-2xl font-semibold tracking-tight text-white">Profile</h1>
        <p className="mt-2 text-sm text-subtext">
          Manage your account, subscription, and preferences in settings.
        </p>
        <Link
          href="/settings"
          className="mt-8 inline-block rounded-xl bg-accent px-6 py-2.5 text-sm font-bold text-black transition hover:shadow-glow"
        >
          Open settings
        </Link>
        <p className="mt-6">
          <Link href="/dashboard" className="text-sm text-subtext hover:text-white">
            ← Back to dashboard
          </Link>
        </p>
      </div>
    </div>
  );
}
