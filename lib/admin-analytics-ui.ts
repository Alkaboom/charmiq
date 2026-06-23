/** Visual tokens for admin analytics (YouTube Studio–style). */
export const ADMIN_UI = {
  pageBg: '#FAFAFA',
  cardBg: '#FFFFFF',
  border: '#ECECEC',
  accent: '#534AB7',
  accentLight: '#7F77DD',
  accentFaint: '#CECBF6',
  label: '#6B6B6B',
  number: '#1A1A1A',
  numberMuted: '#9CA3AF',
  radius: 14,
  padding: 20,
} as const;

export function formatAdminNumber(n: number): { text: string; muted: boolean } {
  return { text: String(n), muted: n === 0 };
}
