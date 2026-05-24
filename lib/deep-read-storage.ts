import 'server-only';

import type { SupabaseClient } from '@supabase/supabase-js';

const BUCKET = 'deep-read-screenshots';
const MAX_VISION_IMAGES = 10;

export type ImagePayload = { base64: string; mimeType: string };

function extFromMime(mime: string): string {
  if (mime.includes('png')) return 'png';
  if (mime.includes('webp')) return 'webp';
  if (mime.includes('gif')) return 'gif';
  return 'jpg';
}

export function normalizeBase64(b64: string): string {
  const i = b64.indexOf('base64,');
  return i >= 0 ? b64.slice(i + 7) : b64;
}

export async function uploadScreenshotBatch(
  supabase: SupabaseClient,
  userId: string,
  deepReadId: string,
  images: ImagePayload[],
): Promise<string[]> {
  const paths: string[] = [];
  const batch = Date.now();

  for (let i = 0; i < images.length; i++) {
    const img = images[i]!;
    const ext = extFromMime(img.mimeType || 'image/jpeg');
    const path = `${userId}/deep-read/${deepReadId}/${batch}-${i}.${ext}`;
    const buffer = Buffer.from(normalizeBase64(img.base64), 'base64');
    const { error } = await supabase.storage.from(BUCKET).upload(path, buffer, {
      contentType: img.mimeType || 'image/jpeg',
      upsert: false,
    });
    if (error) {
      console.error('[deep-read-storage] upload failed:', error.message);
      continue;
    }
    paths.push(path);
  }

  return paths;
}

export async function downloadScreenshot(
  supabase: SupabaseClient,
  path: string,
): Promise<ImagePayload | null> {
  const { data, error } = await supabase.storage.from(BUCKET).download(path);
  if (error || !data) {
    console.error('[deep-read-storage] download failed:', path, error?.message);
    return null;
  }
  const buf = Buffer.from(await data.arrayBuffer());
  const mimeType = data.type || 'image/jpeg';
  return { base64: buf.toString('base64'), mimeType };
}

export async function loadScreenshotsForVision(
  supabase: SupabaseClient,
  paths: string[],
  newImages: ImagePayload[] = [],
): Promise<ImagePayload[]> {
  const fromStorage = paths.slice(-MAX_VISION_IMAGES);
  const downloaded: ImagePayload[] = [];

  for (const path of fromStorage) {
    const img = await downloadScreenshot(supabase, path);
    if (img) downloaded.push(img);
  }

  if (downloaded.length > 0) {
    return downloaded.slice(-MAX_VISION_IMAGES);
  }

  return newImages.slice(0, MAX_VISION_IMAGES);
}

export async function signScreenshotUrls(
  supabase: SupabaseClient,
  paths: string[],
  expiresIn = 3600,
): Promise<Array<{ path: string; url: string }>> {
  const out: Array<{ path: string; url: string }> = [];
  for (const path of paths) {
    const { data, error } = await supabase.storage.from(BUCKET).createSignedUrl(path, expiresIn);
    if (!error && data?.signedUrl) {
      out.push({ path, url: data.signedUrl });
    }
  }
  return out;
}

export function mergeScreenshotPaths(existing: string[], added: string[]): string[] {
  const seen = new Set(existing);
  const merged = [...existing];
  for (const p of added) {
    if (!seen.has(p)) {
      seen.add(p);
      merged.push(p);
    }
  }
  return merged;
}
