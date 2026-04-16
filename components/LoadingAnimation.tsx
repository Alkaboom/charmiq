'use client';

export function LoadingAnimation() {
  return (
    <div className="flex flex-col items-center py-16">
      <div className="relative h-20 w-20">
        <div className="absolute inset-0 animate-ping rounded-full bg-accent/20" />
        <div className="absolute inset-2 animate-pulse rounded-full bg-accent/10" />
        <div className="absolute inset-4 rounded-full bg-accent/5" />
      </div>
      <p className="mt-6 text-sm text-subtext animate-pulse">Analyzing conversation patterns...</p>
    </div>
  );
}
