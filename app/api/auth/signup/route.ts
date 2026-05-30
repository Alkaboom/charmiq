import { NextResponse } from 'next/server';

import { findAuthUserByEmail, registerConfirmedUser } from '@/lib/auth-signup-server';
import { recordAnalyticsEvent } from '@/lib/analytics';

export async function POST(request: Request) {
  let body: { email?: string; password?: string };
  try {
    body = (await request.json()) as { email?: string; password?: string };
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
  }

  const email = String(body.email ?? '').trim();
  const password = String(body.password ?? '');

  if (!email || !password) {
    return NextResponse.json({ error: 'Email and password are required.' }, { status: 400 });
  }

  try {
    const result = await registerConfirmedUser(email, password);
    if (!result.ok) {
      return NextResponse.json(
        { error: result.message, code: result.code },
        { status: result.code === 'INVALID' ? 400 : 409 },
      );
    }
    const authUser = await findAuthUserByEmail(email);
    if (authUser) {
      void recordAnalyticsEvent({
        eventName: 'signup_complete',
        userId: authUser.id,
        meta: { created: result.created },
      });
    }
    return NextResponse.json({ ok: true, created: result.created });
  } catch (e) {
    console.error('[auth/signup]', e);
    return NextResponse.json(
      { error: e instanceof Error ? e.message : 'Could not create account.' },
      { status: 500 },
    );
  }
}
