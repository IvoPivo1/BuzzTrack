import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Logo } from '@/components/brand/Logo';
import { FillCan } from '@/components/drinks/FillCan';
import { Tappable } from '@/components/ui/Tappable';
import { Text } from '@/components/ui/Text';
import { formatMg, formatMoney, formatVolume } from '@/domain/format';
import type { Totals } from '@/domain/stats';
import type { Badge, Currency } from '@/domain/types';
import { FriendsButton } from '@/features/friends/FriendsButton';
import { NameBadge } from '@/features/profile/NameBadge';
import { Avatar } from '@/features/profile/Avatar';
import { brand, gutter, maxContentWidth, onBrand, radius, space } from '@/theme/tokens';

interface Props {
  today: Totals;
  referenceMg: number;
  currency: Currency;
  name: string;
  badge: Badge | null;
  avatar: string | null;
}

const CAN = 236;

export function TodayHero({ today, referenceMg, currency, name, badge, avatar }: Props) {
  const insets = useSafeAreaInsets();
  const over = today.caffeineMg > referenceMg;
  const unknown = today.unknownCaffeine;
  // With a value missing, "below your level" could be false, so it isn't claimed.
  const status = over
    ? `${formatMg(today.caffeineMg - referenceMg)} over your level`
    : unknown > 0
      ? `${unknown} without a caffeine value`
      : `${formatMg(referenceMg - today.caffeineMg)} below your level`;

  return (
    <View style={[styles.field, { paddingTop: insets.top + space.md }]}>
      <View style={styles.content}>
        <View style={styles.header}>
          <Logo color={onBrand} bolt={brand.lime} />
          <View style={styles.links}>
            <FriendsButton />
            <Tappable accessibilityLabel="Profile and settings" onPress={() => router.push('/profile')}>
              <Avatar uri={avatar} size={44} background={onBrand} color={brand.lime} />
            </Tappable>
          </View>
        </View>

        <View style={styles.main}>
          <View style={styles.words}>
            <View style={styles.greeting}>
              <Text variant="heading" color={onBrand}>
                {name ? `Today, ${name}` : 'Today'}
              </Text>
              {badge ? <NameBadge badge={badge} /> : null}
            </View>
            <View accessible accessibilityLabel={`${today.drinks} ${today.drinks === 1 ? 'drink' : 'drinks'} today`}>
              <Text variant="hero" color={onBrand} numberOfLines={1}>
                {today.drinks}
              </Text>
              <Text variant="heading" color={onBrand} style={{ marginTop: -8 }}>
                {today.drinks === 1 ? 'drink' : 'drinks'}
              </Text>
            </View>
            <View style={styles.caffeine}>
              <Text variant="strong" color={onBrand}>
                {unknown > 0 ? 'At least ' : ''}
                {formatMg(today.caffeineMg)} caffeine
              </Text>
              <Text variant="small" color={onBrand}>
                {status}
              </Text>
            </View>
          </View>
          <View
            accessible
            accessibilityRole="progressbar"
            accessibilityLabel="Caffeine today compared with your own level"
            accessibilityValue={{ min: 0, max: referenceMg, now: Math.min(referenceMg, Math.round(today.caffeineMg)) }}
            style={styles.can}>
            <FillCan level={today.caffeineMg / referenceMg} height={CAN} liquid={over ? brand.orange : brand.purple} shell="#E9FBC4" outline={onBrand} />
          </View>
        </View>

        <View style={styles.figures}>
          <Figure value={formatVolume(today.volumeMl)} label="volume" />
          <Figure
            value={formatMoney(today.spend, currency)}
            label={today.unknownPrice > 0 ? `spent, ${today.unknownPrice} not counted` : 'spent'}
          />
        </View>
      </View>
    </View>
  );
}

function Figure({ value, label }: { value: string; label: string }) {
  return (
    <View accessible style={{ flex: 1 }}>
      <Text variant="heading" color={onBrand} numberOfLines={1}>
        {value}
      </Text>
      <Text variant="small" color={onBrand}>
        {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  field: {
    backgroundColor: brand.lime, borderBottomLeftRadius: radius.field, borderBottomRightRadius: radius.field,
    paddingHorizontal: gutter, paddingBottom: space.xl,
  },
  content: { width: '100%', maxWidth: maxContentWidth, alignSelf: 'center', gap: space.lg },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  links: { flexDirection: 'row', gap: space.md },
  main: { flexDirection: 'row', justifyContent: 'space-between', gap: space.md },
  words: { flex: 1, justifyContent: 'space-between', paddingVertical: space.sm },
  greeting: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: space.sm, rowGap: 2 },
  caffeine: { gap: 2 },
  can: { transform: [{ rotate: '7deg' }], marginRight: space.lg },
  figures: { flexDirection: 'row', gap: space.lg },
});
