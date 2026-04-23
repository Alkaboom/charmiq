'use client';

import Link from 'next/link';

export default function ToolsView() {
  return (
    <div className="min-h-screen bg-background px-4 pb-24 pt-8">
      <div className="mx-auto max-w-2xl">
        <h1 className="text-2xl font-bold text-white">Tools</h1>
        <p className="mt-1 text-sm text-subtext">Paraphraser, pickup lines, and more live under your subscription.</p>
        <ul className="mt-8 space-y-3">
          <li>
            <Link
              href="/paraphrase"
              className="block rounded-2xl border border-white/10 bg-card p-4 text-sm font-medium text-white transition hover:border-violet/30"
            >
              Paraphraser
            </Link>
          </li>
          <li>
            <Link
              href="/pickup"
              className="block rounded-2xl border border-white/10 bg-card p-4 text-sm font-medium text-white transition hover:border-violet/30"
            >
              Pickup lines
            </Link>
          </li>
        </ul>
        <p className="mt-6 text-center text-sm text-subtext">
          <Link href="/dashboard" className="text-accent hover:underline">
            ← Back to dashboard
          </Link>
        </p>
      </div>
    </div>
  );
}
