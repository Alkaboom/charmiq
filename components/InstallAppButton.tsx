'use client';

/* ------------------------------------------------------------------ */
/*  TEMPORARY — landing-page "Download for mobile" button.            */
/*  Prompts PWA install on Android/Chrome; shows iOS instructions     */
/*  elsewhere. Safe to delete once the app is published to stores.    */
/* ------------------------------------------------------------------ */

import { useEffect, useState } from 'react';

import { ANALYTICS_EVENTS } from '@/lib/analytics-events';
import { trackClientEvent } from '@/lib/analytics-client';

type BeforeInstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
};

export function InstallAppButton() {
  const [deferred, setDeferred] = useState<BeforeInstallPromptEvent | null>(null);
  const [installed, setInstalled] = useState(false);
  const [showIOSHelp, setShowIOSHelp] = useState(false);
  const [isIOS, setIsIOS] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    /* Already running as an installed app → hide the whole button. */
    const standalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as Navigator & { standalone?: boolean }).standalone === true;
    if (standalone) {
      setInstalled(true);
      return;
    }

    /* Rough iOS detection for fallback instructions. */
    const ua = window.navigator.userAgent.toLowerCase();
    setIsIOS(/iphone|ipad|ipod/.test(ua));

    const onPrompt = (e: Event) => {
      e.preventDefault();
      setDeferred(e as BeforeInstallPromptEvent);
    };
    const onInstalled = () => setInstalled(true);

    window.addEventListener('beforeinstallprompt', onPrompt);
    window.addEventListener('appinstalled', onInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', onPrompt);
      window.removeEventListener('appinstalled', onInstalled);
    };
  }, []);

  async function handleClick() {
    trackClientEvent(ANALYTICS_EVENTS.installAppClick);
    if (deferred) {
      await deferred.prompt();
      const { outcome } = await deferred.userChoice;
      if (outcome === 'accepted') setInstalled(true);
      setDeferred(null);
      return;
    }
    /* No native prompt — show the instruction sheet. */
    setShowIOSHelp(true);
  }

  if (installed) return null;

  return (
    <>
      <section className="px-6 pb-16 pt-2">
        <div className="mx-auto max-w-3xl">
          <div
            className="flex flex-col items-center gap-3 rounded-2xl border border-white/[0.08] px-6 py-8 text-center sm:flex-row sm:justify-between sm:gap-6 sm:text-left"
            style={{ background: '#0d0d14' }}
          >
            <div>
              <p className="text-sm font-semibold text-white">Get CharmIQ on your phone</p>
              <p className="mt-1 text-xs" style={{ color: '#888888' }}>
                Install the app for a faster, full-screen experience.
              </p>
            </div>
            <button
              type="button"
              onClick={() => void handleClick()}
              className="inline-flex items-center gap-2 rounded-full px-6 py-3 text-sm font-bold transition-all hover:brightness-110 hover:shadow-[0_0_30px_rgba(0,255,127,0.35)]"
              style={{ background: '#00FF7F', color: '#000000' }}
            >
              <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v12m0 0l-4-4m4 4l4-4M4 20h16" />
              </svg>
              Download for Mobile
            </button>
          </div>
        </div>
      </section>

      {/* Fallback instruction sheet (iOS + desktops) */}
      {showIOSHelp ? (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 p-4 backdrop-blur-sm sm:items-center"
          onClick={() => setShowIOSHelp(false)}
        >
          <div
            className="w-full max-w-sm rounded-2xl border border-white/10 p-6 text-left"
            style={{ background: '#111118' }}
            onClick={(e) => e.stopPropagation()}
          >
            <p className="font-display text-base font-semibold text-white">Install CharmIQ</p>

            {isIOS ? (
              <ol className="mt-3 space-y-2 text-sm" style={{ color: '#cccccc' }}>
                <li>
                  1. Tap the <span className="font-semibold text-white">Share</span> icon in Safari
                  (the square with an arrow).
                </li>
                <li>
                  2. Scroll down and tap{' '}
                  <span className="font-semibold text-white">Add to Home Screen</span>.
                </li>
                <li>
                  3. Tap <span className="font-semibold text-white">Add</span> — CharmIQ will appear
                  on your home screen like a normal app.
                </li>
              </ol>
            ) : (
              <ol className="mt-3 space-y-2 text-sm" style={{ color: '#cccccc' }}>
                <li>
                  1. On Android, open this page in{' '}
                  <span className="font-semibold text-white">Chrome</span>.
                </li>
                <li>
                  2. Tap the <span className="font-semibold text-white">⋮ menu</span> (top right).
                </li>
                <li>
                  3. Choose{' '}
                  <span className="font-semibold text-white">Install app</span> or{' '}
                  <span className="font-semibold text-white">Add to Home screen</span>.
                </li>
                <li className="pt-2 text-xs" style={{ color: '#888888' }}>
                  On desktop, click the install icon in the browser address bar.
                </li>
              </ol>
            )}

            <button
              type="button"
              onClick={() => setShowIOSHelp(false)}
              className="mt-5 w-full rounded-full px-5 py-2.5 text-sm font-bold"
              style={{ background: '#00FF7F', color: '#000000' }}
            >
              Got it
            </button>
          </div>
        </div>
      ) : null}
    </>
  );
}
