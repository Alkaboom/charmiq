/**
 * Safe JSON parsing for fetch responses — avoids crashing when the server returns HTML or empty body.
 */

export type ApiErrorBody = {
  error: string;
  code?: string;
  details?: string;
  hint?: string;
  supabaseCode?: string;
  /** Server-side pipeline stage (e.g. storage vs mistral). */
  stage?: string;
  /** Character limit fields */
  plan?: string;
  limit?: number;
  count?: number;
};

export type ParseResult<T> =
  | { ok: true; data: T }
  | { ok: false; status: number; raw: string; error: ApiErrorBody };

export async function parseFetchJson<T>(res: Response): Promise<ParseResult<T>> {
  const raw = await res.text();
  let parsed: unknown = null;
  if (raw.trim()) {
    try {
      parsed = JSON.parse(raw) as unknown;
    } catch {
      return {
        ok: false,
        status: res.status,
        raw,
        error: {
          error: `Server returned non-JSON (${res.status}). First bytes: ${raw.slice(0, 120)}`,
          code: 'INVALID_JSON',
        },
      };
    }
  }

  const obj = (parsed ?? {}) as Record<string, unknown>;

  if (!res.ok) {
    const message =
      typeof obj.error === 'string'
        ? obj.error
        : `Request failed with HTTP ${res.status}${res.statusText ? ` ${res.statusText}` : ''}`;

    return {
      ok: false,
      status: res.status,
      raw,
      error: {
        error: message,
        code: typeof obj.code === 'string' ? obj.code : undefined,
        details: typeof obj.details === 'string' ? obj.details : undefined,
        hint: typeof obj.hint === 'string' ? obj.hint : undefined,
        supabaseCode: typeof obj.supabaseCode === 'string' ? obj.supabaseCode : undefined,
        stage: typeof obj.stage === 'string' ? obj.stage : undefined,
        plan: typeof obj.plan === 'string' ? obj.plan : undefined,
        limit: typeof obj.limit === 'number' ? obj.limit : undefined,
        count: typeof obj.count === 'number' ? obj.count : undefined,
      },
    };
  }

  return { ok: true, data: parsed as T };
}

export function formatApiErrorForToast(e: ApiErrorBody): string {
  const parts = [e.error];
  if (e.stage) parts.push(`(${e.stage})`);
  if (e.hint) parts.push(`Hint: ${e.hint}`);
  if (e.details) parts.push(`Details: ${e.details}`);
  if (e.supabaseCode) parts.push(`[${e.supabaseCode}]`);
  return parts.join(' ');
}
