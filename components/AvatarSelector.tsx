'use client';

import { useEffect, useState } from 'react';

import {
  AVATARS,
  LOCKED_AVATAR_IDS,
  VISIBLE_AVATAR_IDS,
  type AvatarId,
} from '@/constants/avatars';

type Props = {
  value: AvatarId;
  onChange: (id: AvatarId) => void;
  disabled?: boolean;
};

export function AvatarSelector({ value, onChange, disabled }: Props) {
  const [showMore, setShowMore] = useState(false);

  /* Close popup on Escape */
  useEffect(() => {
    if (!showMore) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setShowMore(false); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [showMore]);

  return (
    <>
      <div className="flex items-center gap-1.5 overflow-x-auto whitespace-nowrap scrollbar-none">
        {VISIBLE_AVATAR_IDS.map((aid) => {
          const a = AVATARS[aid];
          const active = value === aid;
          return (
            <button
              key={aid}
              type="button"
              disabled={disabled}
              onClick={() => onChange(aid)}
              className={`shrink-0 rounded-full px-3 py-1.5 text-[11px] font-semibold transition disabled:opacity-50 ${
                active
                  ? 'bg-accent text-black shadow-glow-sm'
                  : 'border border-white/10 text-subtext hover:border-accent/30 hover:text-white'
              }`}
            >
              {a.displayName}
            </button>
          );
        })}

        {/* "+" button to open the locked/coming-soon avatars */}
        {LOCKED_AVATAR_IDS.length > 0 ? (
          <button
            type="button"
            disabled={disabled}
            onClick={() => setShowMore(true)}
            aria-label="More chatbots"
            title="More chatbots"
            className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-white/10 text-subtext transition hover:border-accent/40 hover:text-accent disabled:opacity-50"
          >
            <svg className="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 5v14M5 12h14" />
            </svg>
          </button>
        ) : null}
      </div>

      {/* Popup */}
      {showMore ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
          onClick={() => setShowMore(false)}
        >
          <div
            className="w-full max-w-sm rounded-2xl border border-white/10 bg-card p-5 shadow-[0_0_40px_rgba(0,0,0,0.5)]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex items-start justify-between gap-3">
              <div>
                <h3 className="text-base font-semibold text-white">More chatbots</h3>
                <p className="mt-0.5 text-xs text-subtext">New personalities we&apos;re building.</p>
              </div>
              <button
                type="button"
                onClick={() => setShowMore(false)}
                aria-label="Close"
                className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-subtext transition hover:bg-white/5 hover:text-white"
              >
                <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            <div className="space-y-2">
              {LOCKED_AVATAR_IDS.map((aid) => {
                const a = AVATARS[aid];
                return (
                  <LockedAvatarCard key={aid} name={a.displayName} description={a.description} />
                );
              })}
            </div>

            <p className="mt-4 text-center text-[11px] text-subtext/60">
              Upgrade coming soon — these chatbots are in development.
            </p>
          </div>
        </div>
      ) : null}
    </>
  );
}

/* --- Coming-soon card (no literal lock; click shows a notice) --- */

function LockedAvatarCard({ name, description }: { name: string; description: string }) {
  const [notice, setNotice] = useState(false);

  useEffect(() => {
    if (!notice) return;
    const t = setTimeout(() => setNotice(false), 2400);
    return () => clearTimeout(t);
  }, [notice]);

  return (
    <button
      type="button"
      onClick={() => setNotice(true)}
      className="group relative flex w-full items-center justify-between gap-3 rounded-xl border border-white/10 bg-background/40 px-4 py-3 text-left transition hover:border-accent/40 hover:bg-background/60"
    >
      <div className="min-w-0">
        <p className="text-sm font-semibold text-white">{name}</p>
        <p className="truncate text-[11px] text-subtext">{description}</p>
      </div>
      <span className="shrink-0 rounded-full border border-accent/30 bg-accent/10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-accent">
        In dev
      </span>

      {notice ? (
        <span className="pointer-events-none absolute inset-x-2 -bottom-2 translate-y-full rounded-lg border border-accent/30 bg-background px-3 py-1.5 text-center text-[11px] text-accent shadow-[0_0_14px_rgba(0,255,127,0.25)]">
          Upgrade coming soon — chatbot in development
        </span>
      ) : null}
    </button>
  );
}
