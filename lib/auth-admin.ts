import 'server-only';

function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

/** First admin email from ADMIN_EMAIL (comma-separated list supported). */
export function getAdminEmail(): string | undefined {
  const list = parseAdminEmailsList(process.env.ADMIN_EMAIL);
  return list[0];
}

/**
 * Extra admin emails from ADMIN_EMAILS — comma-separated (e.g. "admin1@example.com,admin2@example.com").
 * Combined with ADMIN_EMAIL for a full allowlist.
 */
function parseAdminEmailsList(raw: string | undefined): string[] {
  if (!raw?.trim()) return [];
  return raw
    .split(',')
    .map((s) => normalizeEmail(s))
    .filter(Boolean);
}

/** All admin emails (ADMIN_EMAIL + ADMIN_EMAILS). Each var may be comma-separated. */
export function getAdminEmailsSet(): Set<string> {
  const set = new Set<string>();
  for (const e of parseAdminEmailsList(process.env.ADMIN_EMAIL)) {
    set.add(e);
  }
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
