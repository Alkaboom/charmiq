'use client';

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="en">
      <body
        className="min-h-screen bg-[#0a0a0a] font-sans antialiased text-white"
        style={{ fontFamily: 'system-ui, sans-serif' }}
      >
        <div className="flex min-h-screen flex-col items-center justify-center px-4 text-center">
          <h2 className="text-lg font-semibold">Something went wrong</h2>
          <p className="mt-2 max-w-sm text-sm text-white/60">{error.message || 'An unexpected error occurred.'}</p>
          <button
            type="button"
            onClick={() => reset()}
            className="mt-6 rounded-xl bg-violet px-5 py-2.5 text-sm font-bold text-white transition hover:brightness-110"
          >
            Try again
          </button>
        </div>
      </body>
    </html>
  );
}
