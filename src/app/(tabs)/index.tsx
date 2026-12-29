import { router } from 'expo-router';
import { useMemo } from 'react';
import { ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { EntryRow } from '@/components/drinks/EntryRow';
import { EmptyState } from '@/components/ui/EmptyState';
import { TAB_BAR_SPACE } from '@/components/ui/Screen';
import { Section } from '@/components/ui/Section';
import { Tappable } from '@/components/ui/Tappable';
import { Text } from '@/components/ui/Text';
import { summariseCollection } from '@/domain/collection';
import { dayLabel, yearOf } from '@/domain/dates';
import { formatMg } from '@/domain/format';
import { inRange, rankBrands, rankProducts, resolveRange, totals } from '@/domain/stats';
import type { DrinkEntry } from '@/domain/types';
import { freshMonth } from '@/domain/wrapped';
import { HighlightCards } from '@/features/home/HighlightCards';
import { QuickLog } from '@/features/home/QuickLog';
import { TodayHero } from '@/features/home/TodayHero';
import { WeekCard } from '@/features/home/WeekCard';
import { FriendsToday } from '@/features/friends/FriendsToday';
import { MonthReady } from '@/features/wrapped/MonthReady';
import { SampleNotice } from '@/features/SampleNotice';
import { useAccount } from '@/state/Account';
import { useAppData } from '@/state/AppData';
import { useToday } from '@/state/useToday';
import { gutter, maxContentWidth, space } from '@/theme/tokens';
import { useTheme } from '@/theme/useTheme';

const openEntry = (entry: DrinkEntry) => router.push({ pathname: '/entry/[id]', params: { id: entry.id } });

export default function Home() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const today = useToday();
  const { entries, priced, products, catalogue, preferences, sync } = useAppData();
  const { account } = useAccount();

  const summary = useMemo(() => {
    const byId = new Map(products.map((p) => [p.id, p]));
    const recent = entries.slice(0, 40);
    const year = inRange(priced, resolveRange('year', today, priced));
    return {
      today: totals(inRange(priced, { from: today, to: today })),
      year: totals(year),
      yearCans: rankProducts(year).slice(0, 3).map((p) => p.sample),
      favourite: rankBrands(entries)[0],
      collection: summariseCollection(entries, catalogue),
      usual: rankProducts(recent).flatMap((r) => byId.get(r.key) ?? []).slice(0, 8),
    };
  }, [entries, priced, products, catalogue, today]);

  const monthToShow = useMemo(() => freshMonth(entries, today), [entries, today]);

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: theme.background }}
      contentContainerStyle={{ paddingBottom: insets.bottom + TAB_BAR_SPACE }}>
      <TodayHero
        today={summary.today} referenceMg={preferences.caffeineReferenceMg} currency={preferences.currency}
        name={preferences.displayName} badge={preferences.badge} avatar={preferences.avatar}
      />
      <View style={{ padding: gutter, paddingTop: space.xl }}>
        <View style={{ width: '100%', maxWidth: maxContentWidth, alignSelf: 'center', gap: space.xxl }}>
          <SampleNotice />
          {sync.restoring ? (
            <EmptyState title="Getting your drinks" message="Your log and collection are on their way to this phone." />
          ) : entries.length === 0 ? (
            <EmptyState
              title="What's your first drink?"
              message={`${account ? 'Scan the can' : 'Pick it from the list'} and your week, spending and collection start filling in here.`}
              action={account ? { label: 'Scan a drink', onPress: () => router.push('/scan') } : { label: 'Log a drink', onPress: () => router.push('/log') }}
            />
          ) : (
            <>
              {monthToShow ? <MonthReady month={monthToShow} /> : null}
              {summary.usual.length > 0 ? (
                <Section title="Your usuals">
                  <QuickLog products={summary.usual} />
                </Section>
              ) : null}
              {account ? <FriendsToday key={account.id} today={today} /> : null}
              <Section title="This week">
                <WeekCard entries={priced} today={today} currency={preferences.currency} />
              </Section>
              <HighlightCards
                favourite={summary.favourite}
                collection={summary.collection}
                year={yearOf(today)}
                yearTotals={summary.year}
                yearCans={summary.yearCans}
              />
              <Section title="Latest drinks" action={{ label: 'All history', onPress: () => router.navigate('/history') }}>
                <View style={{ gap: space.sm }}>
                  {entries.slice(0, 4).map((e) => (
                    <EntryRow key={e.id} entry={e} currency={preferences.currency} day={dayLabel(e.localDate, today)} onPress={openEntry} />
                  ))}
                </View>
              </Section>
            </>
          )}
          <View style={{ gap: space.xs }}>
            <Text variant="small" tone="textMuted">
              Your caffeine level is a marker you chose, {formatMg(preferences.caffeineReferenceMg)} a day. It isn&apos;t medical
              advice or a target. Children, teenagers and anyone pregnant or with a health condition should ask a doctor what is
              right for them.
            </Text>
            <Tappable hitSlop={12} onPress={() => router.push('/profile')} style={{ alignSelf: 'flex-start' }}>
              <Text variant="label" tone="accent">
                Change your level
              </Text>
            </Tappable>
          </View>
        </View>
      </View>
    </ScrollView>
  );
}
