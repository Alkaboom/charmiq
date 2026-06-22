import { cookies } from 'next/headers';

import { ANALYTICS_VISITOR_COOKIE } from '@/lib/analytics-visitor';
import { recordAnalyticsEvent } from '@/lib/analytics';
import { createClient } from '@/lib/supabase/server';

export default async function OnboardingLayout({ children }: { children: React.ReactNode }) {
  const cookieStore = cookies();
  const visitorId = cookieStore.get(ANALYTICS_VISITOR_COOKIE)?.value ?? null;
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (user) {
    return children;
  }

  await recordAnalyticsEvent({
    eventName: 'onboarding_view',
    visitorId,
    userId: null,
    path: '/onboarding',
  });

  return children;
}
