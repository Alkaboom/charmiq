'use client';

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-background px-4 text-center">
      <h2 className="font-display text-lg font-semibold text-white">Something went wrong</h2>
      <p className="mt-2 max-w-sm text-sm text-subtext">{error.message || 'An unexpected error occurred.'}</p>
      <button
        type="button"
        onClick={() => reset()}
        className="mt-6 rounded-xl bg-violet px-5 py-2.5 text-sm font-bold text-white transition hover:brightness-110"
      >
        Try again
      </button>
    </div>
  );
}
