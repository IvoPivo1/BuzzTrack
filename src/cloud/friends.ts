import type { AddFriendResult, BlockedPerson, Friend, FriendRating, Reaction, ReactionKey, ReportReason, SharedDrink } from '@/domain/friends';

import type { Badge } from '@/domain/types';

import { supabase } from './client';

/** Why a request about friends failed. */
export class FriendsError extends Error {
  constructor(readonly kind: 'offline' | 'failed') {
    super(kind);
  }
}

async function call<T>(name: string, args?: Record<string, string | null>): Promise<T> {
  if (!supabase) throw new FriendsError('failed');
  const { data, error, status } = await supabase.rpc(name, args);
  // supabase-js reports a failed connection as status 0.
  if (error) throw new FriendsError(status === 0 ? 'offline' : 'failed');
  return data as T;
}

interface FriendRow {
  user_id: string;
  state: Friend['state'];
  display_name: string;
  avatar: string | null;
  found: number | null;
  badge: Badge | null;
  favourite_product_id: string | null;
}

export async function listFriends(): Promise<Friend[]> {
  const rows = await call<FriendRow[]>('list_friends');
  return rows.map((r) => ({
    id: r.user_id, state: r.state, name: r.display_name, avatar: r.avatar, found: r.found, badge: r.badge, favouriteId: r.favourite_product_id,
  }));
}

/** The ids of the catalogue drinks a friend found. Empty for anyone who isn't a friend. */
export async function friendCollection(id: string): Promise<string[]> {
  const rows = await call<{ product_id: string }[]>('friend_collection', { p_user_id: id });
  return rows.map((r) => r.product_id);
}

export const countFriendRequests = () => call<number>('count_friend_requests');
export const myFriendCode = () => call<string>('my_friend_code');
/** The old code stops working. Friends stay. */
export const newFriendCode = () => call<string>('new_friend_code');
export const addFriend = (code: string) => call<AddFriendResult>('add_friend', { p_code: code });
/** False when the request was taken back. */
export const acceptFriend = (id: string) => call<boolean>('accept_friend', { p_user_id: id });
/** Ends a friendship, declines a request or takes one back. */
export const removeFriend = (id: string) => call<null>('remove_friend', { p_user_id: id });
/** Ends the friendship or request for good. With a reason it also files a report. False when the person is no longer in the list. */
export const blockPerson = (id: string, reason: ReportReason | null) =>
  call<boolean>('block_person', reason ? { p_user_id: id, p_reason: reason } : { p_user_id: id });
export const unblockPerson = (id: string) => call<null>('unblock_person', { p_user_id: id });
export async function listBlocked(): Promise<BlockedPerson[]> {
  const rows = await call<{ user_id: string; display_name: string }[]>('list_blocked');
  return rows.map((r) => ({ id: r.user_id, name: r.display_name }));
}

/** Newest first. Holds friends who share what they drink, and the user's own drinks when they share theirs. */
export async function friendsToday(today: string): Promise<SharedDrink[]> {
  const rows = await call<{ user_id: string; entry_id: string; product_id: string; reactions: Reaction[] }[]>('friends_today', { p_day: today });
  return rows.map((r) => ({ ownerId: r.user_id, entryId: r.entry_id, productId: r.product_id, reactions: r.reactions }));
}
/** null takes the reaction back. False when the drink is no longer shared. */
export const reactToDrink = ({ ownerId, entryId }: SharedDrink, emoji: ReactionKey | null) =>
  call<boolean>('react_to_drink', { p_user_id: ownerId, p_entry_id: entryId, p_emoji: emoji });
export async function friendRatings(productId: string): Promise<FriendRating[]> {
  const rows = await call<{ user_id: string; display_name: string; stars: number }[]>('friend_ratings', { p_product_id: productId });
  return rows.map((r) => ({ id: r.user_id, name: r.display_name, stars: r.stars }));
}
/** Tells the developer about a drink that isn't in the catalogue. */
export const suggestDrink = (drink: { brand: string; name: string; details: string }) =>
  call<'sent' | 'limit'>('suggest_drink', { p_brand: drink.brand, p_name: drink.name, p_details: drink.details });
