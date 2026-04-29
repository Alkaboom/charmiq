import 'server-only';

function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

/** Legacy: single primary admin from ADMIN_EMAIL */
export function getAdminEmail(): string | undefined {
  const raw = process.env.ADMIN_EMAIL?.trim();
  return raw ? normalizeEmail(raw) : undefined;
}

/**
 * Extra admin emails from ADMIN_EMAILS — comma-separated (e.g. "a@x.com,b@y.com").
 * Combined with ADMIN_EMAIL for a full allowlist.
 */
function parseAdminEmailsList(raw: string | undefined): string[] {
  if (!raw?.trim()) return [];
  return raw
    .split(',')
    .map((s) => normalizeEmail(s))
    .filter(Boolean);
}

/** All admin emails (ADMIN_EMAIL + ADMIN_EMAILS). */
export function getAdminEmailsSet(): Set<string> {
  const set = new Set<string>();
  const primary = getAdminEmail();
  if (primary) set.add(primary);
  for (const e of parseAdminEmailsList(process.env.ADMIN_EMAILS)) {
    set.add(e);
  }
  return set;
}

/** True when email matches ADMIN_EMAIL or any address in ADMIN_EMAILS */
export function isAdminEmail(email: string | null | undefined): boolean {
  if (!email) return false;
  return getAdminEmailsSet().has(normalizeEmail(email));
}
