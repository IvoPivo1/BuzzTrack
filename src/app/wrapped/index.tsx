import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Can } from '@/components/drinks/Can';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Icon } from '@/components/ui/Icon';
import { IconButton } from '@/components/ui/IconButton';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { Screen } from '@/components/ui/Screen';
import { Section } from '@/components/ui/Section';
import { Tappable } from '@/components/ui/Tappable';
import { Text } from '@/components/ui/Text';
import { collectibleEntries } from '@/domain/collection';
import { monthLabel, yearOf } from '@/domain/dates';
import { plural } from '@/domain/format';
import { rankProducts } from '@/domain/stats';
import { MIN_WRAPPED_DRINKS, wrappedMonths, wrappedYears, type WrappedMonth, type WrappedYear } from '@/domain/wrapped';
import { PURPLE } from '@/features/wrapped/theme';
import { SampleNotice } from '@/features/SampleNotice';
import { goBack } from '@/navigation';
import { useAppData } from '@/state/AppData';
import { useToday } from '@/state/useToday';
import { brand, fonts, onBrand, radius, space } from '@/theme/tokens';
import { useTheme } from '@/theme/useTheme';

/** A year keeps its colour, whichever others are in the list. */
const FIELDS = [
  { back: brand.lime, front: onBrand },
  { back: PURPLE, front: '#FFFFFF' },
  { back: brand.orange, front: onBrand },
  { back: brand.blue, front: onBrand },
] as const;
/** Puts lime, the colour of the first slide, on 2026. */
const fieldOf = (year: string) => FIELDS[(Number(year) + 2) % FIELDS.length];

const play = (year: string, sample?: '1') => router.push({ pathname: '/wrapped/[year]', params: { year, ...(sample ? { sample } : null) } });

export default function WrappedYears() {
  const { entries } = useAppData();
  const today = useToday();
  const years = useMemo(() => {
    const log = collectibleEntries(entries);
    return wrappedYears(entries, today).map((y) => ({
      ...y,
      can: rankProducts(log.filter((e) => yearOf(e.localDate) === y.year))[0]?.sample,
    }));
  }, [entries, today]);
  const months = useMemo(() => wrappedMonths(entries, today), [entries, today]);
  const [allMonths, setAllMonths] = useState(false);
  const ready = years.filter((y) => y.ready);

  return (
    <Screen title="Wrapped" action={<IconButton icon="close" label="Close" onPress={goBack} />}>
      <SampleNotice />
      {years.map((y) => {
        if (!y.ready) return <NotReady key={y.year} year={y} />;
        const field = fieldOf(y.year);
        return (
          <Tappable
            key={y.year}
            hitSlop={0}
            accessibilityLabel={`${y.year}, ${plural(y.drinks, 'drink')}${y.running ? ' so far' : ''}. Play`}
            onPress={() => play(y.year)}
            style={[styles.year, { backgroundColor: field.back }]}>
            <View style={{ flex: 1 }}>
              <Text color={field.front} maxFontSizeMultiplier={1} style={styles.number}>
                {y.year}
              </Text>
              <Text variant="label" color={field.front}>
                {plural(y.drinks, 'drink')}
                {y.running ? ' so far' : ''}
              </Text>
              <View style={{ marginTop: 'auto' }}>
                <Icon name="play-circle" size={40} color={field.front} />
              </View>
            </View>
            {y.can ? (
              <View style={styles.can}>
                <Can product={y.can} height={196} />
              </View>
            ) : null}
          </Tappable>
        );
      })}
      {months.length > 0 ? (
        <Section title="Your months">
          <View style={{ gap: space.sm }}>
            {(allMonths ? months : months.slice(0, 6)).map((m) => (
              <MonthRow key={m.month} month={m} />
            ))}
            {!allMonths && months.length > 6 ? <Button label="Show all months" kind="secondary" onPress={() => setAllMonths(true)} /> : null}
          </View>
        </Section>
      ) : null}
      {years.filter((y) => y.drinks > 0).length > 1 ? (
        <Button label="Compare years" kind="secondary" icon="git-compare-outline" onPress={() => router.push('/compare')} />
      ) : null}
      {ready.length === 0 ? (
        <Button label="See a sample Wrapped" kind="secondary" icon="play" onPress={() => play(yearOf(today), '1')} />
      ) : (
        <Text variant="small" tone="textMuted">
          Every recap stays here and follows your log, so correcting a drink corrects them too.
        </Text>
      )}
    </Screen>
  );
}

function MonthRow({ month: m }: { month: WrappedMonth }) {
  const theme = useTheme();
  const drinks = `${plural(m.drinks, 'drink')}${m.running ? ' so far' : ''}`;
  return (
    <Tappable
      hitSlop={0} accessibilityLabel={`${monthLabel(m.month)}, ${drinks}. Play`} onPress={() => play(m.month)}
      style={[styles.month, { backgroundColor: theme.surface }]}>
      <View style={{ flex: 1 }}>
        <Text variant="strong">{monthLabel(m.month)}</Text>
        <Text variant="small" tone="textMuted">
          {drinks}
        </Text>
      </View>
      <Icon name="play-circle" size={32} color={theme.accent} />
    </Tappable>
  );
}

function NotReady({ year: y }: { year: WrappedYear }) {
  const theme = useTheme();
  const missing = MIN_WRAPPED_DRINKS - y.drinks;
  return (
    <Card style={{ padding: space.xl }}>
      <Text maxFontSizeMultiplier={1} style={styles.number}>
        {y.year}
      </Text>
      <Text tone="textMuted">
        {y.running
          ? `Your Wrapped opens at ${MIN_WRAPPED_DRINKS} drinks. ${missing === 1 ? 'One' : missing} to go, and there's no hurry.`
          : `Only ${plural(y.drinks, 'drink')} this year, too few for a Wrapped.`}
      </Text>
      {y.running ? <ProgressBar value={y.drinks / MIN_WRAPPED_DRINKS} color={theme.mark} track={theme.sunken} /> : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  year: { borderRadius: radius.field, padding: space.xl, minHeight: 208, flexDirection: 'row', overflow: 'hidden' },
  month: { flexDirection: 'row', alignItems: 'center', gap: space.md, borderRadius: radius.card, paddingHorizontal: space.lg, paddingVertical: space.md },
  number: { fontFamily: fonts.displayHeavy, fontSize: 52, lineHeight: 60, letterSpacing: -2.5 },
  can: { marginBottom: -72, marginTop: 8, marginRight: 8, transform: [{ rotate: '12deg' }] },
});
