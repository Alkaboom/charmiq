import { NextResponse } from 'next/server';

import { createClient } from '@/lib/supabase/server';

const BUCKET = 'deep-read-screenshots';

type UploadImage = {
  base64: string;
  mimeType: string;
  fileName?: string;
};

function extFromMime(mime: string): string {
  if (mime.includes('png')) return 'png';
  if (mime.includes('webp')) return 'webp';
  if (mime.includes('gif')) return 'gif';
  return 'jpg';
}

function normalizeBase64(b64: string): string {
  const i = b64.indexOf('base64,');
  return i >= 0 ? b64.slice(i + 7) : b64;
}

export async function POST(request: Request) {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  let body: { images?: UploadImage[]; deepReadId?: string; characterId?: string };
  try {
    body = (await request.json()) as { images?: UploadImage[]; deepReadId?: string; characterId?: string };
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
  }

  const images = body.images?.slice(0, 5) ?? [];
  if (images.length < 1) {
    return NextResponse.json({ error: 'Provide at least one image' }, { status: 400 });
  }

  const paths: string[] = [];
  for (let i = 0; i < images.length; i++) {
    const img = images[i]!;
    const ext = extFromMime(img.mimeType || 'image/jpeg');
    const sessionId = body.deepReadId ?? body.characterId ?? 'misc';
    const path = `${user.id}/deep-read/${sessionId}/${Date.now()}-${i}.${ext}`;
    const buffer = Buffer.from(normalizeBase64(img.base64), 'base64');
    const { error } = await supabase.storage.from(BUCKET).upload(path, buffer, {
      contentType: img.mimeType || 'image/jpeg',
      upsert: false,
    });
    if (error) {
      console.error('[deep-read/upload]', error);
      return NextResponse.json({ error: 'Upload failed' }, { status: 500 });
    }
    paths.push(path);
  }

  return NextResponse.json({ paths });
}
