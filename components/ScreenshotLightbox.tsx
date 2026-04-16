'use client';

import { useCallback, useEffect, useState } from 'react';
import { createPortal } from 'react-dom';

export type LightboxItem = { path: string; preview: string };

type Props = {
  items: LightboxItem[];
  /** Active index, or null when closed */
  index: number | null;
  onClose: () => void;
  /** Called when navigating to another image */
  onIndexChange: (nextIndex: number) => void;
};

export function ScreenshotLightbox({ items, index, onClose, onIndexChange }: Props) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const open = index !== null && index >= 0 && index < items.length;
  const total = items.length;
  const current = open ? items[index!] : null;
  const displayNum = open ? index! + 1 : 0;

  const goPrev = useCallback(() => {
    if (index === null || total === 0) return;
    const next = index <= 0 ? total - 1 : index - 1;
    onIndexChange(next);
  }, [index, total, onIndexChange]);

  const goNext = useCallback(() => {
    if (index === null || total === 0) return;
    const next = index >= total - 1 ? 0 : index + 1;
    onIndexChange(next);
  }, [index, total, onIndexChange]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        goPrev();
      }
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        goNext();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose, goPrev, goNext]);

  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, [open]);

  if (!mounted || !open || !current?.preview) {
    return null;
  }

  const overlay = (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Screenshot preview"
      className="fixed inset-0 z-[200] flex animate-charm-lightbox-fade flex-col items-center justify-center bg-black/90 p-4 sm:p-6"
      onClick={onClose}
    >
      <button
        type="button"
        onClick={onClose}
        className="absolute right-3 top-3 z-10 flex h-11 w-11 items-center justify-center rounded-full bg-white/10 text-white transition hover:bg-white/20 sm:right-5 sm:top-5"
        aria-label="Close"
      >
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden>
          <path
            d="M18 6L6 18M6 6l12 12"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
          />
        </svg>
      </button>

      {total > 1 ? (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            goPrev();
          }}
          className="absolute left-2 top-1/2 z-10 flex h-12 w-12 -translate-y-1/2 items-center justify-center rounded-full bg-white/10 text-white transition hover:bg-white/20 sm:left-4 sm:h-14 sm:w-14"
          aria-label="Previous image"
        >
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden>
            <path
              d="M15 18l-6-6 6-6"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </button>
      ) : null}

      {total > 1 ? (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            goNext();
          }}
          className="absolute right-2 top-1/2 z-10 flex h-12 w-12 -translate-y-1/2 items-center justify-center rounded-full bg-white/10 text-white transition hover:bg-white/20 sm:right-4 sm:h-14 sm:w-14"
          aria-label="Next image"
        >
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden>
            <path
              d="M9 18l6-6-6-6"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </button>
      ) : null}

      <div
        className="relative flex max-h-[min(90vh,100%)] max-w-[min(95vw,100%)] flex-1 items-center justify-center"
        onClick={(e) => e.stopPropagation()}
      >
        {/* eslint-disable-next-line @next/next/no-img-element -- lightbox needs intrinsic sizing */}
        <img
          key={current.path}
          src={current.preview}
          alt=""
          className="max-h-[85vh] max-w-full object-contain shadow-2xl"
          draggable={false}
        />
      </div>

      <p className="mt-4 shrink-0 text-sm tabular-nums text-white/80">
        {displayNum} of {total}
      </p>
    </div>
  );

  return createPortal(overlay, document.body);
}
