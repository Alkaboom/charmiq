import Link from 'next/link';

type Props = {
  subtitle?: string;
  className?: string;
};

export function OutOfPromptsBanner({
  subtitle = 'Upgrade to keep rewriting messages.',
  className = 'mb-5',
}: Props) {
  return (
    <div className={`rounded-2xl border border-red-500/20 bg-red-500/5 px-4 py-3 ${className}`}>
      <div className="flex items-center gap-3">
        <div className="flex-1">
          <p className="text-sm font-semibold text-white">You&apos;ve run out of responses today</p>
          <p className="mt-0.5 text-xs text-subtext">{subtitle}</p>
        </div>
        <Link
          href="/upgrade"
          className="shrink-0 rounded-xl bg-red-500 px-5 py-2.5 text-xs font-bold text-white shadow-lg shadow-red-500/20 transition hover:bg-red-400"
        >
          Upgrade Now
        </Link>
      </div>
    </div>
  );
}
