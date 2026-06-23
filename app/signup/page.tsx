'use client';

import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Suspense, useMemo, useState } from 'react';

import { redirectAfterSignIn } from '@/lib/auth-client';
import { registerAndSignIn } from '@/lib/auth-signup-client';
import { nextFromAuthSearchParams, setAuthNextCookie } from '@/lib/auth-next';
import { phSignupCompleted } from '@/lib/posthog-client';
import { resolvePostLoginPath } from '@/lib/post-login-destination';
import { applyThemeToDocument, DEFAULT_SIGNED_IN_THEME, STORAGE_KEY } from '@/lib/theme-shared';
import { createClient } from '@/lib/supabase/client';

export const dynamic = 'force-dynamic';

function SignupForm() {
  const searchParams = useSearchParams();
  const next = useMemo(() => nextFromAuthSearchParams(searchParams), [searchParams]);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const supabase = createClient();

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);

    const result = await registerAndSignIn(supabase, email, password);
    if (!result.ok) {
      setLoading(false);
      setError(result.message);
      return;
    }

    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      setLoading(false);
      setError('Account created but the session did not start. Try logging in.');
      return;
    }

    phSignupCompleted(user.id);

    const funnelNext = nextFromAuthSearchParams(searchParams);
    const hasFunnel =
      searchParams.has('redirect') ||
      (searchParams.has('next') && searchParams.get('next') !== '/dashboard');
    const destination = hasFunnel
      ? funnelNext
      : await resolvePostLoginPath(supabase, user.id);
    applyThemeToDocument(DEFAULT_SIGNED_IN_THEME);
    localStorage.setItem(STORAGE_KEY, DEFAULT_SIGNED_IN_THEME);
    const ok = await redirectAfterSignIn(supabase, destination);
    if (!ok) {
      setLoading(false);
      setError('Account created but the session did not start. Try logging in.');
    }
  }

  async function google() {
    setLoading(true);
    setError(null);
    setAuthNextCookie(next);
    const origin = window.location.origin;
    const { error: err } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: `${origin}/auth/callback?next=${encodeURIComponent(next)}`,
        queryParams: { prompt: 'select_account' },
      },
    });
    setLoading(false);
    if (err) setError(err.message);
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-background px-4 py-10">
      <div className="w-full max-w-md">
        <Link
          href="/"
          className="mb-6 inline-flex items-center gap-1.5 text-sm text-subtext transition-colors hover:text-white"
        >
          <span aria-hidden="true">←</span> Back to home
        </Link>
      </div>
      <div className="w-full max-w-md rounded-2xl border border-white/5 bg-card p-8">
        <h1 className="font-display text-2xl font-semibold tracking-tight text-white">Create your account</h1>
        <p className="mt-2 text-sm text-subtext">Start coaching conversations with CharmIQ.</p>

        <form onSubmit={onSubmit} className="mt-8 space-y-4">
          <div>
            <label className="text-xs text-subtext">Email</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="mt-1 w-full rounded-xl border border-white/10 bg-background px-4 py-3 text-sm text-white outline-none transition focus:border-accent"
            />
          </div>
          <div>
            <label className="text-xs text-subtext">Password</label>
            <div className="relative mt-1">
              <input
                type={showPassword ? 'text' : 'password'}
                required
                minLength={8}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full rounded-xl border border-white/10 bg-background px-4 py-3 pr-11 text-sm text-white outline-none transition focus:border-accent"
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-subtext hover:text-white transition"
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? (
                  <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M3.98 8.223A10.477 10.477 0 001.934 12C3.226 16.338 7.244 19.5 12 19.5c.993 0 1.953-.138 2.863-.395M6.228 6.228A10.45 10.45 0 0112 4.5c4.756 0 8.773 3.162 10.065 7.498a10.523 10.523 0 01-4.293 5.774M6.228 6.228L3 3m3.228 3.228l3.65 3.65m7.894 7.894L21 21m-3.228-3.228l-3.65-3.65m0 0a3 3 0 10-4.243-4.243m4.242 4.242L9.88 9.88"
                    />
                  </svg>
                ) : (
                  <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M2.036 12.322a1.012 1.012 0 010-.639C3.423 7.51 7.36 4.5 12 4.5c4.638 0 8.573 3.007 9.963 7.178.07.207.07.431 0 .639C20.577 16.49 16.64 19.5 12 19.5c-4.638 0-8.573-3.007-9.963-7.178z"
                    />
                    <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                  </svg>
                )}
              </button>
            </div>
          </div>
          {error ? <p className="text-sm text-red-400">{error}</p> : null}
          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-xl bg-accent py-3 text-sm font-bold text-black transition hover:shadow-glow disabled:opacity-50"
          >
            {loading ? 'Creating...' : 'Sign up'}
          </button>
        </form>

        <div className="mt-6 flex items-center gap-3">
          <div className="h-px flex-1 bg-white/10" />
          <span className="text-xs text-subtext">or</span>
          <div className="h-px flex-1 bg-white/10" />
        </div>

        <button
          type="button"
          onClick={() => void google()}
          disabled={loading}
          className="mt-4 flex w-full items-center justify-center gap-3 rounded-xl border border-white/10 bg-white/[0.03] py-3 text-sm font-medium text-white transition hover:bg-white/[0.07] disabled:opacity-50"
        >
          <svg className="h-5 w-5 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
            <path
              d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
              fill="#4285F4"
            />
            <path
              d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
              fill="#34A853"
            />
            <path
              d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z"
              fill="#FBBC05"
            />
            <path
              d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
              fill="#EA4335"
            />
          </svg>
          Continue with Google
        </button>

        <p className="mt-6 text-center text-sm text-subtext">
          Already have an account?{' '}
          <Link
            href={searchParams.toString() ? `/login?${searchParams.toString()}` : '/login'}
            className="text-accent hover:underline"
          >
            Log in
          </Link>
        </p>
      </div>
    </div>
  );
}

export default function SignupPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-background text-subtext">Loading...</div>
      }
    >
      <SignupForm />
    </Suspense>
  );
}
