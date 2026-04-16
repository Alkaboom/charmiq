import 'server-only';

/** Normalized admin email from env (lowercase). */
export function getAdminEmail(): string | undefined {
  const raw = process.env.ADMIN_EMAIL?.trim();
  return raw ? raw.toLowerCase() : undefined;
}

/** True when the session email matches ADMIN_EMAIL (CharmIQ owner / full access). */
export function isAdminEmail(email: string | null | undefined): boolean {
  const admin = getAdminEmail();
  if (!admin || !email) return false;
  return email.trim().toLowerCase() === admin;
}
