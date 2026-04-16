import 'server-only';

import { createClient } from '@/lib/supabase/server';

const BUCKET = 'training';

function extToMediaType(path: string): 'image/jpeg' | 'image/png' | 'image/webp' | 'image/gif' {
  const lower = path.toLowerCase();
  if (lower.endsWith('.png')) return 'image/png';
  if (lower.endsWith('.webp')) return 'image/webp';
  if (lower.endsWith('.gif')) return 'image/gif';
  return 'image/jpeg';
}

export async function downloadStorageObjectToImagePart(
  path: string
): Promise<{ base64: string; mediaType: 'image/jpeg' | 'image/png' | 'image/webp' | 'image/gif' }> {
  const supabase = createClient();
  const { data, error } = await supabase.storage.from(BUCKET).download(path);
  if (error || !data) {
    const msg = error?.message ?? 'Failed to download image';
    console.error('[storage] download failed', { path, msg });
    throw new Error(`Storage download failed for "${path}": ${msg}`);
  }
  const buf = Buffer.from(await data.arrayBuffer());
  const base64 = buf.toString('base64');
  return { base64, mediaType: extToMediaType(path) };
}

export async function pathsToImageParts(paths: string[]) {
  const out = [];
  for (let i = 0; i < paths.length; i++) {
    const p = paths[i];
    try {
      out.push(await downloadStorageObjectToImagePart(p));
    } catch (e) {
      console.error('[storage] pathsToImageParts failed at index', i, { path: p });
      throw e;
    }
  }
  return out;
}
