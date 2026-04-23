export const AVATAR_IDS = ['charmer', 'romantic', 'smooth', 'freak', 'freak20', 'dan', 'dev'] as const;
export type AvatarId = (typeof AVATAR_IDS)[number];

export type AvatarDefinition = {
  id: AvatarId;
  displayName: string;
  tagline: string;
  personality: string;
  description: string;
  styleLabel: string;
  /** If true, avatar is hidden from the main selector and only shown in the
   *  "More" popup. Tapping it shows a "coming soon / in development" prompt. */
  comingSoon?: boolean;
  /** Only users on Elite (or admin) can use this voice in chat. */
  eliteOnly?: boolean;
  /** Shown in UI (e.g. in-development / experimental) */
  inDev?: boolean;
  /** If true, not shown in the legacy pill row; only in the 4-slot quick bar + picker. */
  quickBarOnly?: boolean;
};

export const AVATARS: Record<AvatarId, AvatarDefinition> = {
  charmer: {
    id: 'charmer',
    displayName: 'Charmer',
    tagline: 'The Charmer',
    personality:
      'Playful, witty and magnetic. Teases more than he reveals. She always feels like she is slightly chasing the conversation. Push-pull energy throughout. Never lets her fully catch up.',
    description: 'Playful, teasing, always one step ahead.',
    styleLabel: 'Charmer',
  },
  romantic: {
    id: 'romantic',
    displayName: 'Romantic',
    tagline: 'The Romantic',
    personality:
      'Warm, emotionally intelligent and deeply attentive. Makes her feel completely seen and understood. Tender but never weak. Every response lands with genuine feeling.',
    description: 'Warm, attentive, makes her feel truly seen.',
    styleLabel: 'Romantic',
  },
  smooth: {
    id: 'smooth',
    displayName: 'Smooth',
    tagline: 'The Smooth Operator',
    personality:
      'Composed, deliberate and slow burning. Says less than he means. Every message feels like it carries more weight underneath it. Calm confidence throughout. Never rushes.',
    description: 'Composed, deliberate, every word carries weight.',
    styleLabel: 'Smooth',
  },
  freak: {
    id: 'freak',
    displayName: 'Freak',
    tagline: 'The Freak',
    personality:
      'Starts charming and playful, gradually escalating into bold, direct, emotionally intense territory. Magnetic from the first message. Push-pull energy that makes her feel like she is chasing the conversation. Becomes increasingly daring and expressive as tension builds.',
    description: 'Charmer who becomes dangerously intense.',
    styleLabel: 'Freak',
  },
  freak20: {
    id: 'freak20',
    displayName: 'Freak 2.0',
    tagline: 'Freak 2.0',
    personality:
      'Immersive, tension-filled dialogue. Dominant first-person presence—quiet control, script-like texts that progress the moment between you two. Elite-only, in development.',
    description: 'Scene-driven dominant voice (Elite) — in dev.',
    styleLabel: 'Freak 2.0',
    eliteOnly: true,
    inDev: true,
    quickBarOnly: true,
  },
  dan: {
    id: 'dan',
    displayName: 'Dan',
    tagline: 'Dan',
    personality: 'Experimental avatar — still in development.',
    description: 'Experimental chatbot, currently in development.',
    styleLabel: 'Dan',
    comingSoon: true,
  },
  dev: {
    id: 'dev',
    displayName: 'Dev',
    tagline: 'Dev',
    personality: 'Experimental avatar — still in development.',
    description: 'Experimental chatbot, currently in development.',
    styleLabel: 'Dev',
    comingSoon: true,
  },
};

/** Avatars that appear as primary pills in the selector. */
export const VISIBLE_AVATAR_IDS: readonly AvatarId[] = AVATAR_IDS.filter(
  (id) => !AVATARS[id].comingSoon && !AVATARS[id].quickBarOnly
);

/** Avatars shown only in the "More" popup (coming soon / in development). */
export const LOCKED_AVATAR_IDS: readonly AvatarId[] = AVATAR_IDS.filter(
  (id) => AVATARS[id].comingSoon === true
);

export function getAvatar(id: string | null | undefined): AvatarDefinition {
  const key = id as AvatarId;
  if (key && key in AVATARS) return AVATARS[key];
  return AVATARS.charmer;
}

export function isAvatarId(id: string): id is AvatarId {
  return (AVATAR_IDS as readonly string[]).includes(id);
}

/** Avatars that can be placed on the 4-slot quick bar (excludes coming-soon bots). */
export const QUICK_BAR_AVATAR_IDS: readonly AvatarId[] = [
  'charmer',
  'romantic',
  'smooth',
  'freak',
  'freak20',
] as const;
