'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

import type { DeepReadAnalysis } from '@/types/deep-read';
import {
  DEEP_READ_BODY,
  DEEP_READ_CARD_STYLE,
  DEEP_READ_SECTION_TITLE,
  resolveWaitPlan,
  shouldWaitToReply,
  waitPlanSubtitle,
  waitTimerKey,
} from '@/lib/deep-read-ui';

type Props = {
  deepReadId: string;
  analysis: DeepReadAnalysis;
  analysisRunAt?: string;
};

const WAIT_DAYS = 7;

export function ShouldYouReply({ deepReadId, analysis, analysisRunAt }: Props) {
  const { interest_level: interestLevel, what_to_do_next: actions } = analysis;
  const firstAction = actions?.[0]?.trim() ?? '';
  const wait = shouldWaitToReply(interestLevel, firstAction);
  const dayPlans = resolveWaitPlan(analysis);
  const subtitle = waitPlanSubtitle(interestLevel);

  const [elapsedDay, setElapsedDay] = useState(1);
  const [activeDay, setActiveDay] = useState(0);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!wait) return;
    const key = waitTimerKey(deepReadId);
    const stored = localStorage.getItem(key);
    const startIso = stored ?? analysisRunAt ?? new Date().toISOString();
    if (!stored) localStorage.setItem(key, startIso);

    const tick = () => {
      const elapsed = Math.floor((Date.now() - new Date(startIso).getTime()) / 86_400_000);
      const day = Math.min(WAIT_DAYS, Math.max(1, elapsed + 1));
      setElapsedDay(day);
    };
    tick();
    const id = setInterval(tick, 60_000);
    return () => clearInterval(id);
  }, [deepReadId, wait, analysisRunAt]);

  const scrollToDay = useCallback((index: number) => {
    const el = scrollRef.current;
    if (!el) return;
    const clamped = Math.max(0, Math.min(WAIT_DAYS - 1, index));
    setActiveDay(clamped);
    el.scrollTo({ left: clamped * el.clientWidth, behavior: 'smooth' });
  }, []);

  useEffect(() => {
    if (!wait) return;
    const t = setTimeout(() => scrollToDay(elapsedDay - 1), 50);
    return () => clearTimeout(t);
  }, [elapsedDay, wait, scrollToDay]);

  const onScroll = useCallback(() => {
    const el = scrollRef.current;
    if (!el || el.clientWidth < 1) return;
    const index = Math.round(el.scrollLeft / el.clientWidth);
    setActiveDay(Math.max(0, Math.min(WAIT_DAYS - 1, index)));
  }, []);

  if (wait) {
    return (
      <section
        className="rounded-[20px] border border-white/[0.08] bg-[rgba(239,68,68,0.08)] p-5"
        style={{
          ...DEEP_READ_CARD_STYLE,
          borderLeft: '3px solid #EF4444',
        }}
      >
        <div className="flex items-start gap-3">
          <span className="text-2xl" aria-hidden>
            🚫
          </span>
          <div className="min-w-0 flex-1">
            <h3 className={DEEP_READ_SECTION_TITLE}>Don&apos;t Reply Yet</h3>
            <p className={`mt-2 ${DEEP_READ_BODY}`}>{subtitle}</p>

            <div className="mt-4 flex items-stretch gap-2">
              <button
                type="button"
                onClick={() => scrollToDay(activeDay - 1)}
                disabled={activeDay === 0}
                aria-label="Previous day"
                className="hidden shrink-0 self-center sm:flex h-9 w-9 items-center justify-center rounded-full border border-white/10 bg-black/25 text-lg text-white/70 transition hover:border-white/20 hover:bg-white/10 hover:text-white disabled:pointer-events-none disabled:opacity-30"
              >
                ‹
              </button>

              <div
                ref={scrollRef}
                onScroll={onScroll}
                className="min-w-0 flex-1 flex snap-x snap-mandatory overflow-x-auto [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
              >
                {dayPlans.map((plan, i) => (
                  <div
                    key={`wait-day-${i}`}
                    className="w-full shrink-0 snap-center snap-always pr-1"
                  >
                    <p className="text-sm font-bold tracking-tight text-red-400/90">
                      Day {i + 1} of {WAIT_DAYS}
                      {i + 1 === elapsedDay ? (
                        <span className="ml-2 text-[10px] font-semibold uppercase text-red-300/70">
                          Today
                        </span>
                      ) : null}
                    </p>
                    <p className={`mt-2 ${DEEP_READ_BODY}`}>{plan}</p>
                  </div>
                ))}
              </div>

              <button
                type="button"
                onClick={() => scrollToDay(activeDay + 1)}
                disabled={activeDay >= WAIT_DAYS - 1}
                aria-label="Next day"
                className="hidden shrink-0 self-center sm:flex h-9 w-9 items-center justify-center rounded-full border border-white/10 bg-black/25 text-lg text-white/70 transition hover:border-white/20 hover:bg-white/10 hover:text-white disabled:pointer-events-none disabled:opacity-30"
              >
                ›
              </button>
            </div>

            <div className="mt-4 flex items-center justify-center gap-2">
              {dayPlans.map((_, i) => (
                <button
                  key={`dot-${i}`}
                  type="button"
                  aria-label={`Day ${i + 1}`}
                  onClick={() => scrollToDay(i)}
                  className={`h-2 rounded-full transition-all ${
                    i === activeDay ? 'w-5 bg-red-400' : 'w-2 bg-white/25 hover:bg-white/40'
                  }`}
                />
              ))}
            </div>
            <p className="mt-2 text-center text-[10px] font-medium text-white/35">
              <span className="sm:hidden">Swipe for each day&apos;s move</span>
              <span className="hidden sm:inline">Use arrows or dots to browse each day</span>
            </p>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section
      className="rounded-[20px] border border-white/[0.08] bg-[rgba(16,185,129,0.08)] p-5"
      style={{
        ...DEEP_READ_CARD_STYLE,
        borderLeft: '3px solid #10B981',
      }}
    >
      <div className="flex items-start gap-3">
        <span className="text-2xl" aria-hidden>
          ✅
        </span>
        <div className="min-w-0 flex-1">
          <h3 className={DEEP_READ_SECTION_TITLE}>You Can Reply</h3>
          <p className={`mt-1 ${DEEP_READ_BODY} text-white/70`}>Here&apos;s your best move:</p>
          {firstAction ? (
            <p className={`mt-3 ${DEEP_READ_BODY}`}>{firstAction}</p>
          ) : (
            <p className={`mt-3 ${DEEP_READ_BODY}`}>Follow the steps above, the timing looks right.</p>
          )}
        </div>
      </div>
    </section>
  );
}
