'use client';

import { useEffect } from 'react';

import { createClient } from '@/lib/supabase/client';
import { initPostHog, isPostHogEnabled, phIdentify, posthog } from '@/lib/posthog-client';

type Props = {
  children: React.ReactNode;
};

/** Initializes PostHog client-side and keeps identify in sync with Supabase auth. */
export function PostHogProvider({ children }: Props) {
  useEffect(() => {
    initPostHog();
  }, []);

  useEffect(() => {
    if (!isPostHogEnabled()) return;

    const supabase = createClient();

    void supabase.auth.getUser().then(({ data: { user } }) => {
      if (user?.id) phIdentify(user.id);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (session?.user?.id) {
        phIdentify(session.user.id);
      } else if (_event === 'SIGNED_OUT') {
        try {
          posthog.reset();
        } catch {
          /* fire-and-forget */
        }
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  return children;
}
