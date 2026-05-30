import { NextResponse } from 'next/server';

import { buildAdminAnalytics } from '@/lib/admin-analytics';
import { requireAdminApi } from '@/lib/admin-guard';

export const dynamic = 'force-dynamic';

export async function GET() {
  const guard = await requireAdminApi();
  if (guard instanceof NextResponse) return guard;

  try {
    const analytics = await buildAdminAnalytics();
    return NextResponse.json(analytics);
  } catch (e) {
    console.error('[admin/analytics]', e);
    const msg = e instanceof Error ? e.message : 'Failed to load analytics';
    if (msg.includes('analytics_events') || msg.includes('does not exist')) {
      return NextResponse.json(
        {
          error:
            'Analytics table missing. Run supabase/migrations/20260527_analytics_events.sql in Supabase SQL Editor.',
        },
        { status: 503 },
      );
    }
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
