import { useState } from 'react';
import { View } from 'react-native';

import { Chip } from '@/components/ui/Chip';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { Section } from '@/components/ui/Section';
import { Text } from '@/components/ui/Text';
import { CURRENCY_NAME, plural } from '@/domain/format';
import { CURRENCIES, type Currency } from '@/domain/types';
import { useAppData } from '@/state/AppData';
import { space } from '@/theme/tokens';

/** What prices are in. Nothing is converted, because the app has no exchange rates. */
export function CurrencySection() {
  const { entries, preferences: { currency }, updatePreferences, relabelPrices } = useAppData();
  const [left, setLeft] = useState<Currency | null>(null);
  const priced = (c: Currency) => entries.filter((e) => !e.isSample && e.price !== null && e.currency === c).length;
  const others = entries.filter((e) => !e.isSample && e.price !== null && e.currency !== currency).length;

  const choose = (next: Currency) => {
    if (next === currency) return;
    updatePreferences({ currency: next });
    // Version 1.0 only knew kronor, so a price typed in Oslo or Skopje carries the wrong label.
    if (priced(currency) > 0) setLeft(currency);
  };

  return (
    <Section title="Currency">
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
        {CURRENCIES.map((c) => (
          <Chip key={c} label={c} selected={c === currency} onPress={() => choose(c)} />
        ))}
      </View>
      <Text variant="small" tone="textMuted">
        {CURRENCY_NAME[currency]}.{' '}
        {others > 0
          ? `${plural(others, 'drink')} paid in another currency ${others === 1 ? 'keeps its' : 'keep their'} price and ${others === 1 ? "isn't" : "aren't"} part of the sums.`
          : 'Drinks keep the currency you paid in.'}
      </Text>
      <ConfirmDialog
        visible={left !== null}
        kind="primary"
        title={`Were your earlier prices in ${currency} too?`}
        message={
          left ? `${plural(priced(left), 'price')} ${priced(left) === 1 ? 'is' : 'are'} marked as ${left}. If you typed them in ${currency}, the app can correct the label. The amounts stay the same.` : ''
        }
        confirmLabel={`Yes, they were ${currency}`}
        cancelLabel={`No, keep ${left ?? ''}`}
        onCancel={() => setLeft(null)}
        onConfirm={() => {
          if (left) relabelPrices(left, currency);
          setLeft(null);
        }}
      />
    </Section>
  );
}
