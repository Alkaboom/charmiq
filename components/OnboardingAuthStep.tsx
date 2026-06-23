'use client';

import { useState } from 'react';

import { signInWithPasswordAutoConfirm, registerAndSignIn } from '@/lib/auth-signup-client';
import { setAuthNextCookie } from '@/lib/auth-next';
import { ONBOARDING_RESULT_STEP } from '@/lib/onboarding-quiz-storage';
import { phSignupCompleted } from '@/lib/posthog-client';
import { createClient } from '@/lib/supabase/client';
import type { User } from '@supabase/supabase-js';

type Props = {
  onAuthenticated: (user: User) => void | Promise<void>;
  alreadySignedIn?: boolean;
};

export function OnboardingAuthStep({ onAuthenticated, alreadySignedIn = false }: Props) {
  const [mode, setMode] = useState<'signup' | 'login'>('signup');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const supabase = createClient();
  const oauthNext = `/onboarding?step=${ONBOARDING_RESULT_STEP}`;

  async function finishWithUser() {
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      setLoading(false);
      setError('Session did not start. Please try again.');
      return;
    }
    if (mode === 'signup') {
      phSignupCompleted(user.id);
    }
    await onAuthenticated(user);
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);

    if (mode === 'signup') {
      const result = await registerAndSignIn(supabase, email, password);
      if (!result.ok) {
        setLoading(false);
        setError(result.message);
        return;
      }
    } else {
      const { error: err } = await signInWithPasswordAutoConfirm(supabase, email, password);
      if (err) {
        setLoading(false);
        setError(err.message);
        return;
      }
    }

    await finishWithUser();
  }

  async function google() {
    setLoading(true);
    setError(null);
    setAuthNextCookie(oauthNext);
    const origin = window.location.origin;
    const { error: err } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: `${origin}/auth/callback?next=${encodeURIComponent(oauthNext)}`,
        queryParams: { prompt: 'select_account' },
      },
    });
    setLoading(false);
    if (err) setError(err.message);
  }

  return (
    <section className="flex flex-1 flex-col justify-center">
      <div className="mb-8">
        <div className="mb-5 flex h-16 w-16 items-center justify-center rounded-3xl border border-[#7C3AED]/30 bg-[#7C3AED]/10 text-4xl shadow-[0_0_35px_rgba(124,58,237,0.18)]">
          {alreadySignedIn ? '✅' : mode === 'signup' ? '✨' : '👋'}
        </div>
        <h1 className="font-display text-3xl font-semibold leading-tight tracking-tight text-white sm:text-4xl">
          {alreadySignedIn
            ? "You're signed in"
            : mode === 'signup'
              ? 'Create your free account'
              : 'Welcome back'}
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-white/55">
          {alreadySignedIn
            ? 'Continue to see your CharmIQ type and start your trial.'
            : mode === 'signup'
              ? 'Save your results and unlock your personalized coaching plan.'
              : 'Log in to see your CharmIQ type and next steps.'}
        </p>
      </div>

      {alreadySignedIn ? (
        <button
          type="button"
          disabled={loading}
          onClick={() => {
            setLoading(true);
            void finishWithUser();
          }}
          className="w-full rounded-full bg-[#7C3AED] px-6 py-4 text-sm font-extrabold text-white shadow-[0_0_35px_rgba(124,58,237,0.28)] transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {loading ? 'Please wait...' : 'Continue to my results'}
        </button>
      ) : (
        <>
      <form onSubmit={onSubmit} className="space-y-4">
        <div>
          <label className="text-xs text-white/55">Email</label>
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="mt-1 w-full rounded-2xl border border-white/10 bg-[#111118] px-4 py-3.5 text-sm text-white outline-none transition focus:border-[#7C3AED]/60"
          />
        </div>
        <div>
          <label className="text-xs text-white/55">Password</label>
          <div className="relative mt-1">
            <input
              type={showPassword ? 'text' : 'password'}
              required
              minLength={mode === 'signup' ? 8 : undefined}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full rounded-2xl border border-white/10 bg-[#111118] px-4 py-3.5 pr-11 text-sm text-white outline-none transition focus:border-[#7C3AED]/60"
            />
            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-white/45 transition hover:text-white"
              aria-label={showPassword ? 'Hide password' : 'Show password'}
            >
              {showPassword ? '🙈' : '👁'}
            </button>
          </div>
        </div>
        {error ? <p className="text-sm text-red-400">{error}</p> : null}
        <button
          type="submit"
          disabled={loading}
          className="w-full rounded-full bg-[#7C3AED] px-6 py-4 text-sm font-extrabold text-white shadow-[0_0_35px_rgba(124,58,237,0.28)] transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {loading ? 'Please wait...' : mode === 'signup' ? 'Create account & see results' : 'Log in & see results'}
        </button>
      </form>

      <div className="mt-6 flex items-center gap-3">
        <div className="h-px flex-1 bg-white/10" />
        <span className="text-xs text-white/45">or</span>
        <div className="h-px flex-1 bg-white/10" />
      </div>

      <button
        type="button"
        onClick={() => void google()}
        disabled={loading}
        className="mt-4 flex w-full items-center justify-center gap-3 rounded-2xl border border-white/10 bg-[#111118] py-3.5 text-sm font-semibold text-white transition hover:border-white/20 disabled:opacity-60"
      >
        Continue with Google
      </button>

      <p className="mt-6 text-center text-sm text-white/55">
        {mode === 'signup' ? (
          <>
            Already have an account?{' '}
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setError(null);
              }}
              className="font-semibold text-[#7C3AED] hover:underline"
            >
              Log in
            </button>
          </>
        ) : (
          <>
            New here?{' '}
            <button
              type="button"
              onClick={() => {
                setMode('signup');
                setError(null);
              }}
              className="font-semibold text-[#7C3AED] hover:underline"
            >
              Sign up
            </button>
          </>
        )}
      </p>
        </>
      )}
    </section>
  );
}
