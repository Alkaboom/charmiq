import { NextResponse } from 'next/server';

import { confirmEmailForLogin } from '@/lib/auth-signup-server';

export async function POST(request: Request) {
  let body: { email?: string };
  try {
    body = (await request.json()) as { email?: string };
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
  }

  const email = String(body.email ?? '').trim();
  if (!email) {
    return NextResponse.json({ error: 'Email is required.' }, { status: 400 });
  }

  try {
    const confirmed = await confirmEmailForLogin(email);
    if (!confirmed) {
      return NextResponse.json({ error: 'No account found for that email.' }, { status: 404 });
    }
    return NextResponse.json({ ok: true });
  } catch (e) {
    console.error('[auth/confirm-email]', e);
    return NextResponse.json(
      { error: e instanceof Error ? e.message : 'Could not confirm email.' },
      { status: 500 },
    );
  }
}
