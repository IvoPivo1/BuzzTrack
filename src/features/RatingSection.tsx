import { useCallback } from 'react';
import { StyleSheet, View } from 'react-native';

import { friendRatings } from '@/cloud/friends';
import { Card } from '@/components/ui/Card';
import { Section } from '@/components/ui/Section';
import { StarPicker, Stars } from '@/components/ui/Stars';
import { SwitchRow } from '@/components/ui/SwitchRow';
import { Text } from '@/components/ui/Text';
import { friendName } from '@/domain/friends';
import { useOnline } from '@/features/friends/useOnline';
import { useAccount } from '@/state/Account';
import { useAppData } from '@/state/AppData';
import { space } from '@/theme/tokens';

/** Stars for one drink, and what friends gave it. */
export function RatingSection({ productId }: { productId: string }) {
  const { ratings, rateDrink, preferences, updatePreferences } = useAppData();
  const { account } = useAccount();
  const stars = ratings.find((r) => r.id === productId)?.stars ?? null;
  // Friends only ever see drinks that everyone has in their catalogue.
  const social = account !== null && !productId.startsWith('custom-');
  return (
    <Section title="Your rating">
      <Card>
        <StarPicker value={stars} onChange={(next) => rateDrink(productId, next)} />
        {social && stars !== null && !preferences.shareRatings ? (
          <SwitchRow
            label="Show my stars to friends" hint="All drinks you rated. You can turn it off under Friends" value={false}
            onChange={() => updatePreferences({ shareRatings: true })}
          />
        ) : null}
        {social ? <FriendsStars key={`${account.id}/${productId}`} productId={productId} /> : null}
      </Card>
    </Section>
  );
}

/** Nothing at all when no friend rated it or there is no connection: the rating works without them. */
function FriendsStars({ productId }: { productId: string }) {
  const load = useCallback(() => friendRatings(productId), [productId]);
  const { data } = useOnline(load);
  if (!data || data.length === 0) return null;
  const sorted = [...data].sort((a, b) => friendName(a).localeCompare(friendName(b)));
  return (
    <View style={{ gap: space.sm }}>
      <Text variant="label" tone="textMuted">
        Your friends
      </Text>
      {sorted.map((r) => (
        <View key={r.id} style={styles.row}>
          <Text variant="strong" numberOfLines={1} style={{ flex: 1 }}>
            {friendName(r)}
          </Text>
          <Stars value={r.stars} />
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: space.md, minHeight: 28 },
});
