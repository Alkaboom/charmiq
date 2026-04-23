/** Client-side: emoji per character, chosen on create. Default 🔥. */
export const DEFAULT_CHAR_EMOJI = '🔥';

export function charEmojiStorageKey(characterId: string): string {
  return `ciq_char_emoji_v1_${characterId}`;
}

export function getCharEmojiFromStorage(characterId: string): string {
  if (typeof window === 'undefined') return DEFAULT_CHAR_EMOJI;
  try {
    return window.localStorage.getItem(charEmojiStorageKey(characterId)) ?? DEFAULT_CHAR_EMOJI;
  } catch {
    return DEFAULT_CHAR_EMOJI;
  }
}
