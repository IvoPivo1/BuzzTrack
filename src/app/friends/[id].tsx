import { router, useLocalSearchParams } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { useWindowDimensions, View } from 'react-native';

import { friendCollection, listFriends, removeFriend } from '@/cloud/friends';
import { Button } from '@/components/ui/Button';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { EmptyState } from '@/components/ui/EmptyState';
import { IconButton } from '@/components/ui/IconButton';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { Screen } from '@/components/ui/Screen';
import { Segmented } from '@/components/ui/Segmented';
import { Text } from '@/components/ui/Text';
import { summariseCollection } from '@/domain/collection';
import { plural } from '@/domain/format';
import { friendName } from '@/domain/friends';
import type { Product } from '@/domain/types';
import { FriendCan } from '@/features/friends/FriendCan';
import { ReportButton } from '@/features/friends/ReportButton';
import { PROBLEM_TEXT, useOnline } from '@/features/friends/useOnline';
import { Avatar } from '@/features/profile/Avatar';
import { goBack } from '@/navigation';
import { useAccount } from '@/state/Account';
import { useAppData } from '@/state/AppData';
import { useToast } from '@/state/Toast';
import { brand, onBrand, radius, space } from '@/theme/tokens';

const VIEWS = [{ value: 'all', label: 'All they found' }, { value: 'new', label: 'New to you' }] as const;

/** A friend's cans. */
export default function FriendScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { account } = useAccount();
  return (
    <Screen title="Friend" action={<IconButton icon="close" label="Close" onPress={goBack} />}>
      {account ? (
        <FriendCans key={`${account.id}/${id}`} id={id} />
      ) : (
        <EmptyState title="Sign in to see your friends" message="Friends belong to your account." action={{ label: 'Go to friends', onPress: () => router.replace('/friends') }} />
      )}
    </Screen>
  );
}

function FriendCans({ id }: { id: string }) {
  const { width } = useWindowDimensions();
  const { showToast } = useToast();
  const { entries, catalogue } = useAppData();
  const load = useCallback(async () => {
    const [friends, productIds] = await Promise.all([listFriends(), friendCollection(id)]);
    return { friend: friends.find((f) => f.id === id && f.state === 'friend') ?? null, productIds };
  }, [id]);
  const { data, problem, reload } = useOnline(load);
  const [view, setView] = useState<'all' | 'new'>('all');
  const [asking, setAsking] = useState(false);
  const [busy, setBusy] = useState(false);

  const cans = useMemo(() => {
    const theirs = new Set(data?.productIds);
    const mine = new Set(summariseCollection(entries.filter((e) => !e.isSample), catalogue).items.map((i) => i.key));
    // Retired drinks are left out, as in everyone's own percentage.
    const all = catalogue.filter((p) => p.active);
    const found = all.filter((p) => theirs.has(p.id));
    return { total: all.length, all: found, new: found.filter((p) => !mine.has(p.id)) };
  }, [data, entries, catalogue]);

  if (!data) {
    if (!problem) return <Text tone="textMuted">Getting their cans…</Text>;
    return <EmptyState {...PROBLEM_TEXT[problem]} action={{ label: 'Try again', onPress: () => void reload() }} />;
  }
  if (!data.friend) {
    return (
      <EmptyState
        title="You aren't friends any more" message="One of you ended it, or the account was deleted."
        action={{ label: 'Go to friends', onPress: () => router.replace('/friends') }}
      />
    );
  }

  const name = friendName(data.friend);
  const remove = async () => {
    setAsking(false);
    setBusy(true);
    try {
      await removeFriend(id);
      showToast({ text: `${name} is no longer your friend` });
      goBack();
    } catch {
      showToast({ text: "That didn't reach the server", detail: 'Check your internet and try again' });
      setBusy(false);
    }
  };
  const columns = width >= 560 ? 4 : width >= 340 ? 3 : 2;
  const shown = cans[view];

  return (
    <>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.lg, backgroundColor: brand.orange, borderRadius: radius.card, padding: space.xl }}>
        <Avatar uri={data.friend.avatar} size={72} background={onBrand} color={brand.orange} />
        <View style={{ flex: 1, gap: space.sm }}>
          <Text variant="heading" color={onBrand} accessibilityRole="header" numberOfLines={2}>
            {name}
          </Text>
          <Text variant="label" color={onBrand}>
            {cans.all.length} of {plural(cans.total, 'can')} found
          </Text>
          <ProgressBar value={cans.total > 0 ? cans.all.length / cans.total : 0} color={onBrand} track="rgba(21,21,31,0.2)" />
        </View>
      </View>

      {cans.all.length === 0 ? (
        <EmptyState title="No cans yet" message={`What ${name} finds shows up here.`} />
      ) : (
        <>
          <Segmented label="Show" options={VIEWS} value={view} onChange={setView} />
          {shown.length === 0 ? (
            <EmptyState title="Nothing new" message={`You found every can that ${name} found.`} />
          ) : (
            <View style={{ gap: space.sm }}>
              {rowsOf(shown, columns).map((row) => (
                <View key={row[0].id} style={{ flexDirection: 'row', gap: space.sm }}>
                  {row.map((p) => (
                    <FriendCan key={p.id} product={p} />
                  ))}
                  {/* Keeps the cards of a short last row as wide as the others. */}
                  {Array.from({ length: columns - row.length }, (_, i) => (
                    <View key={i} style={{ flex: 1, padding: 6 }} />
                  ))}
                </View>
              ))}
            </View>
          )}
        </>
      )}

      <View style={{ gap: space.md }}>
        <Button label="Remove friend" kind="danger" disabled={busy} onPress={() => setAsking(true)} />
        <ReportButton person={data.friend} disabled={busy} onBlocked={goBack} />
      </View>
      <ConfirmDialog
        visible={asking}
        title={`Remove ${name}?`}
        message="You stop seeing each other's cans. They aren't told."
        confirmLabel="Remove friend"
        onCancel={() => setAsking(false)}
        onConfirm={() => void remove()}
      />
    </>
  );
}

function rowsOf(products: readonly Product[], columns: number): Product[][] {
  const rows: Product[][] = [];
  for (let i = 0; i < products.length; i += columns) rows.push(products.slice(i, i + columns));
  return rows;
}
