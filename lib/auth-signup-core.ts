export function isEmailNotConfirmedError(message: string): boolean {
  const m = message.toLowerCase();
  return m.includes('email not confirmed') || m.includes('email_not_confirmed');
}

export function isDuplicateAccountError(message: string): boolean {
  const m = message.toLowerCase();
  return m.includes('already') || m.includes('registered') || m.includes('exists');
}
