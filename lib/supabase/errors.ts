import type { PostgrestError } from '@supabase/supabase-js';
import type { AuthError } from '@supabase/supabase-js';

export function isPostgrestError(err: unknown): err is PostgrestError {
  return typeof err === 'object' && err !== null && 'code' in err && 'message' in err;
}

export function isAuthError(err: unknown): err is AuthError {
  return typeof err === 'object' && err !== null && 'message' in err && 'status' in err;
}

export function formatSupabaseError(err: unknown): {
  message: string;
  code?: string;
  details?: string;
  hint?: string;
} {
  if (isPostgrestError(err)) {
    return {
      message: err.message,
      code: err.code,
      details: err.details ?? undefined,
      hint: err.hint ?? undefined,
    };
  }
  if (isAuthError(err)) {
    return { message: err.message, code: String(err.status) };
  }
  if (err instanceof Error) {
    return { message: err.message };
  }
  return { message: 'Unknown error' };
}
