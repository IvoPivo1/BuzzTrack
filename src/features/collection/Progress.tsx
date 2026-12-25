import { router } from 'expo-router';
import { useMemo } from 'react';
import { View } from 'react-native';

import { Can } from '@/components/drinks/Can';
import { Card } from '@/components/ui/Card';
import { ChipRow } from '@/components/ui/ChipRow';
import { Section } from '@/components/ui/Section';
import { StatRow } from '@/components/ui/StatRow';
import { Tappable } from '@/components/ui/Tappable';
import { Text } from '@/components/ui/Text';
import { achievementProgress } from '@/domain/achievements';
import { collectionStats, type CollectionSummary } from '@/domain/collection';
import { dayLabel } from '@/domain/dates';
import { plural } from '@/domain/format';
import { radius, space } from '@/theme/tokens';
import { useTheme } from '@/theme/useTheme';

import { AchievementCard } from './AchievementCard';

const RECENT = 10;

/** The figures behind the album, the latest finds and the achievements. */
export function Progress({ summary, today }: { summary: CollectionSummary; today: string }) {
  const theme = useTheme();
  const stats = useMemo(() => collectionStats(summary), [summary]);
  const achievements = useMemo(() => achievementProgress(summary.items), [summary]);
  const earned = achievements.filter((a) => a.unlockedOn !== null).length;
  const { topBrand, topProduct } = stats;
  return (
    <View style={{ gap: space.xxl }}>
      {summary.items.length > 0 ? (
        <Section title="Latest finds">
          <ChipRow>
            {summary.items.slice(0, RECENT).map((item) => (
              <Tappable
                key={item.key}
                hitSlop={0}
                accessibilityLabel={`${item.product.brand} ${item.product.name}, found ${dayLabel(item.firstDate, today)}`}
                onPress={() => router.push({ pathname: '/collected/[key]', params: { key: item.key } })}
                style={{ width: 112, gap: space.sm }}>
                <View style={{ height: 124, borderRadius: radius.card, backgroundColor: item.product.art.accent, alignItems: 'center', justifyContent: 'center' }}>
                  <Can product={item.product} height={96} />
                </View>
                <View>
                  <Text variant="label" numberOfLines={1}>
                    {item.product.name}
                  </Text>
                  <Text variant="small" tone="textMuted" numberOfLines={1}>
                    {item.product.brand}
                  </Text>
                  <Text variant="small" tone="textMuted">
                    {dayLabel(item.firstDate, today)}
                  </Text>
                </View>
              </Tappable>
            ))}
          </ChipRow>
        </Section>
      ) : null}
      <Section title="Achievements">
        <Text tone="textMuted">
          {earned} of {achievements.length} unlocked. They count different drinks, never how many you have or how much caffeine is in them.
        </Text>
        <View style={{ gap: space.sm }}>
          {achievements.map((a) => (
            <AchievementCard key={a.id} achievement={a} today={today} />
          ))}
        </View>
      </Section>
      <Section title="In numbers">
        <Card style={{ gap: 0, paddingVertical: space.xs, backgroundColor: theme.surface }}>
          <StatRow label="Different drinks found" value={String(stats.uniqueProducts)} />
          <StatRow label="Brands found" value={String(stats.brandsFound)} />
          <StatRow label="Most collected brand" value={topBrand?.name ?? 'None yet'} detail={topBrand ? plural(topBrand.count, 'different drink') : undefined} />
          <StatRow label="Most often in your hand" value={topProduct?.product.name ?? 'None yet'} detail={topProduct ? plural(topProduct.count, 'time') : undefined} />
          <StatRow label="Still to find" value={String(stats.remaining)} last />
        </Card>
      </Section>
    </View>
  );
}
