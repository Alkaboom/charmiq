export const RELATIONSHIP_TAGS = ['New', 'Friend', 'Situationship', 'Dating', 'Ex'] as const;

export type RelationshipTag = (typeof RELATIONSHIP_TAGS)[number];
