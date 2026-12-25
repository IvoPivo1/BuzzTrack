import type { AddFriendResult, BlockedPerson, Friend, ReportReason } from '@/domain/friends';

import { supabase } from './client';

/** Why a request about friends failed. */
export class FriendsError extends Error {
  constructor(readonly kind: 'offline' | 'failed') {
    super(kind);
  }
}

async function call<T>(name: string, args?: Record<string, string>): Promise<T> {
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
}

export async function listFriends(): Promise<Friend[]> {
  const rows = await call<FriendRow[]>('list_friends');
  return rows.map((r) => ({ id: r.user_id, state: r.state, name: r.display_name, avatar: r.avatar, found: r.found }));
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
