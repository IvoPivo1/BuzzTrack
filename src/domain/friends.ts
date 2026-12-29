import type { Badge } from './types';

export interface Friend {
  id: string;
  /** `incoming` waits for the user's answer, `outgoing` for the other person's. */
  state: 'friend' | 'incoming' | 'outgoing';
  name: string;
  avatar: string | null;
  /** Catalogue drinks found. null until they are friends. */
  found: number | null;
  badge: Badge | null;
  /** The catalogue drink they picked as their favourite. */
  favouriteId: string | null;
}

/** The words are what the database stores. None of them praises drinking more. */
export const REACTIONS = { yum: '😋', love: '❤️', laugh: '😂', wow: '😮', eyes: '👀', sleepy: '😴' } as const;
export type ReactionKey = keyof typeof REACTIONS;
export const REACTION_KEYS = Object.keys(REACTIONS) as ReactionKey[];

export interface Reaction {
  emoji: ReactionKey;
  /** null for someone else's reaction to a friend's drink. Those are only counted. */
  by: string | null;
}

/** A catalogue drink someone had today. */
export interface SharedDrink {
  ownerId: string;
  entryId: string;
  productId: string;
  reactions: readonly Reaction[];
}

/** How many of each reaction, in a fixed order. */
export const countReactions = (reactions: readonly Reaction[]) =>
  REACTION_KEYS.map((emoji) => ({ emoji, count: reactions.filter((r) => r.emoji === emoji).length })).filter((r) => r.count > 0);

/** The same reactions after `me` picked another one, or none. */
export const withReaction = (reactions: readonly Reaction[], me: string, emoji: ReactionKey | null): Reaction[] => [
  ...reactions.filter((r) => r.by !== me), ...(emoji ? [{ emoji, by: me }] : []),
];

export interface FriendRating {
  id: string;
  name: string;
  stars: number;
}

export type AddFriendResult = 'requested' | 'waiting' | 'accepted' | 'already' | 'self' | 'unknown' | 'full' | 'blocked';

export interface BlockedPerson {
  id: string;
  name: string;
}

/** What someone can report. The database knows the same three. */
export type ReportReason = 'name' | 'picture' | 'other';

const CODE_LENGTH = 8;

/** Reads a code the way people pass them on: with a dash, in small letters, or as the whole link. Null when it can't be one. */
export function parseFriendCode(input: string): string | null {
  const fromLink = /[?&]code=([^&#\s]*)/i.exec(input)?.[1];
  const code = (fromLink ?? input).toUpperCase().replace(/[^A-Z0-9]/g, '');
  return code.length === CODE_LENGTH ? code : null;
}

export const formatFriendCode = (code: string) => `${code.slice(0, 4)}-${code.slice(4)}`;

export const friendLink = (address: string, code: string) => `${address}/friends?code=${code}`;

/** Names are optional in the profile. */
export const friendName = ({ name }: Pick<Friend, 'name'>) => name.trim() || 'Someone without a name';

/** In alphabetical order, so nobody is ranked by how much they drink. */
export function groupFriends(all: readonly Friend[]): Record<Friend['state'], Friend[]> {
  const sorted = [...all].sort((a, b) => friendName(a).localeCompare(friendName(b)) || a.id.localeCompare(b.id));
  const of = (state: Friend['state']) => sorted.filter((f) => f.state === state);
  return { friend: of('friend'), incoming: of('incoming'), outgoing: of('outgoing') };
}
