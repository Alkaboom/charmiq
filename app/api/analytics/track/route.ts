import { NextResponse } from 'next/server';

import { recordAnalyticsEvent } from '@/lib/analytics';
import { createClient } from '@/lib/supabase/server';

const MAX_EVENTS_PER_BODY = 5;
const ALLOWED = new Set([
  'onboarding_view',
  'onboarding_step',
  'onboarding_answer',
  'onboarding_complete',
  'onboarding_skip',
  'onboarding_cta',
  'settings_admin_click',
  'upgrade_view',
  'install_app_click',
  'dashboard_view',
]);

export async function POST(request: Request) {
  let body: {
    eventName?: string;
    visitorId?: string;
    sessionId?: string;
    path?: string;
    meta?: Record<string, unknown>;
    events?: { eventName: string; meta?: Record<string, unknown> }[];
  };

  try {
    body = (await request.json()) as typeof body;
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 });
  }

  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const visitorId = String(body.visitorId ?? '').slice(0, 64) || null;
  const sessionId = String(body.sessionId ?? '').slice(0, 64) || null;
  const path = String(body.path ?? '').slice(0, 256) || null;

  const batch = body.events?.length
    ? body.events.slice(0, MAX_EVENTS_PER_BODY)
    : body.eventName
      ? [{ eventName: body.eventName, meta: body.meta }]
      : [];

  if (!batch.length) {
    return NextResponse.json({ error: 'No events' }, { status: 400 });
  }

  for (const ev of batch) {
    const name = String(ev.eventName ?? '').slice(0, 64);
    if (!ALLOWED.has(name)) continue;
    const saved = await recordAnalyticsEvent({
      eventName: name,
      visitorId,
      userId: user?.id ?? null,
      sessionId,
      path,
      meta: ev.meta ?? {},
    });
    if (!saved) {
      return NextResponse.json(
        {
          error:
            'Analytics storage unavailable. Run supabase/migrations/20260527_analytics_events.sql in Supabase SQL Editor.',
          code: 'ANALYTICS_SETUP',
        },
        { status: 503 },
      );
    }
  }

  return NextResponse.json({ ok: true });
}
