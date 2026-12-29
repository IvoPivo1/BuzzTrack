import { countReactions, formatFriendCode, friendLink, groupFriends, parseFriendCode, withReaction, type Friend } from '@/domain/friends';

test('a code is read however it was passed on', () => {
  for (const input of ['ABCD2345', 'abcd-2345', '  abcd 2345 ', friendLink('https://example.com', 'ABCD2345'), 'Add me: https://example.com/friends?code=ABCD2345 '])
    expect(parseFriendCode(input)).toBe('ABCD2345');
  expect(parseFriendCode(formatFriendCode('ABCD2345'))).toBe('ABCD2345');
});

test('anything else is not a code', () => {
  for (const input of ['', 'ABCD', 'ABCD23456', 'https://example.com/friends']) expect(parseFriendCode(input)).toBeNull();
});

test('friends are grouped by state and listed by name, not by cans', () => {
  const friend = (id: string, name: string, state: Friend['state'], found: number | null = null): Friend => ({ id, name, state, found, avatar: null, badge: null, favouriteId: null });
  const groups = groupFriends([friend('1', 'Bo', 'friend', 50), friend('2', 'Ada', 'friend', 1), friend('3', '', 'incoming'), friend('4', 'Cy', 'outgoing')]);
  expect(groups.friend.map((f) => f.name)).toEqual(['Ada', 'Bo']);
  expect(groups.incoming.map((f) => f.id)).toEqual(['3']);
  expect(groups.outgoing.map((f) => f.id)).toEqual(['4']);
});

test('a new reaction replaces only your own', () => {
  const before = [{ emoji: 'yum', by: 'me' }, { emoji: 'yum', by: null }] as const;
  expect(countReactions(withReaction(before, 'me', 'wow'))).toEqual([{ emoji: 'yum', count: 1 }, { emoji: 'wow', count: 1 }]);
  expect(countReactions(withReaction(before, 'me', null))).toEqual([{ emoji: 'yum', count: 1 }]);
});
