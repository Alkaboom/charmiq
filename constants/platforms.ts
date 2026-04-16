export const PLATFORMS = [
  'Instagram',
  'Discord',
  'Tinder',
  'Snapchat',
  'WhatsApp',
  'Telegram',
  'University',
  'Work',
  'IRL',
  'Other',
] as const;

export type Platform = (typeof PLATFORMS)[number];
