export interface Friend {
  id: string;
  /** `incoming` waits for the user's answer, `outgoing` for the other person's. */
  state: 'friend' | 'incoming' | 'outgoing';
  name: string;
  avatar: string | null;
  /** Catalogue drinks found. null until they are friends. */
  found: number | null;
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
