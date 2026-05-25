'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

type ScreenshotItem = { path: string; url: string };

type Props = {
  deepReadId: string;
  paths: string[];
  onAddMore?: (files: File[]) => void;
  uploading?: boolean;
  allowAdd?: boolean;
  showProgress?: boolean;
};

export function ScreenshotGallery({
  deepReadId,
  paths,
  onAddMore,
  uploading = false,
  allowAdd = true,
  showProgress = true,
}: Props) {
  const [items, setItems] = useState<ScreenshotItem[]>([]);
  const [fullscreen, setFullscreen] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const loadSigned = useCallback(async () => {
    if (!paths.length) {
      setItems([]);
      return;
    }
    const res = await fetch('/api/deep-read/screenshots', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ deepReadId }),
    });
    if (!res.ok) return;
    const data = (await res.json()) as { screenshots: ScreenshotItem[] };
    setItems(data.screenshots ?? []);
  }, [deepReadId, paths.length]);

  useEffect(() => {
    void loadSigned();
  }, [loadSigned, paths]);

  const count = paths.length;
  const max = 20;

  return (
    <>
      <div className="rounded-2xl border border-[color:var(--surface-border)] bg-card px-4 py-3 shadow-sm">
        <div className="mx-auto max-w-lg">
          {showProgress ? (
            <>
              <div className="flex items-center justify-between">
                <p className="text-xs font-medium text-subtext">
                  {count}/{max} screenshots
                </p>
                <p className="text-[10px] text-subtext">Swipe to browse</p>
              </div>
              <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-[color:var(--dr-track)]">
                <div
                  className="h-full rounded-full bg-[color:var(--theme-accent)] transition-all"
                  style={{ width: `${Math.min(100, (count / max) * 100)}%` }}
                />
              </div>
            </>
          ) : (
            <p className="text-xs font-medium text-subtext">Screenshots</p>
          )}
          <div className="mt-3 flex gap-2 overflow-x-auto pb-1 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {items.map((item) => (
              <button
                key={item.path}
                type="button"
                onClick={() => setFullscreen(item.url)}
                className="relative h-16 w-12 shrink-0 overflow-hidden rounded-lg border border-white/10"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={item.url} alt="" className="h-full w-full object-cover" />
              </button>
            ))}
            {allowAdd && onAddMore ? (
              <button
                type="button"
                disabled={uploading}
                onClick={() => fileRef.current?.click()}
                className="flex h-16 w-12 shrink-0 flex-col items-center justify-center rounded-lg border border-dashed border-violet/40 bg-violet/10 text-violet transition hover:border-violet/60 disabled:opacity-50"
              >
                <span className="text-lg leading-none">+</span>
                <span className="mt-0.5 text-[9px] font-semibold">Add</span>
              </button>
            ) : null}
          </div>
        </div>
      </div>

      {allowAdd && onAddMore ? (
        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          multiple
          className="hidden"
          onChange={(e) => {
            const files = Array.from(e.target.files ?? []);
            if (files.length) onAddMore(files);
            if (fileRef.current) fileRef.current.value = '';
          }}
        />
      ) : null}

      {fullscreen ? (
        <button
          type="button"
          className="fixed inset-0 z-[70] flex items-center justify-center bg-black/90 p-4"
          onClick={() => setFullscreen(null)}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={fullscreen} alt="" className="max-h-full max-w-full rounded-lg object-contain" />
        </button>
      ) : null}
    </>
  );
}
