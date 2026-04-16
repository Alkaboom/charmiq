import type { PostgrestError } from '@supabase/supabase-js';

/** PostgREST / Postgres when a column is missing from the remote schema cache. */
export function isMissingColumnError(error: PostgrestError | null | undefined): boolean {
  if (!error?.message) return false;
  const m = error.message.toLowerCase();
  return (
    m.includes('could not find') ||
    m.includes('schema cache') ||
    m.includes('column') && m.includes('does not exist')
  );
}
