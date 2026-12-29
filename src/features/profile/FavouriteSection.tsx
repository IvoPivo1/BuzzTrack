import { router } from 'expo-router';
import { useMemo } from 'react';
import { View } from 'react-native';

import { Button } from '@/components/ui/Button';
import { Section } from '@/components/ui/Section';
import { Text } from '@/components/ui/Text';
import { favouriteOf } from '@/domain/collection';
import { plural } from '@/domain/format';
import { DrinkBanner } from '@/features/DrinkBanner';
import { useAccount } from '@/state/Account';
import { useAppData } from '@/state/AppData';
import { space } from '@/theme/tokens';

/** The drink on someone's profile: the one they picked, or else the one they log most. */
export function FavouriteSection() {
  const { entries, products, preferences: { favouriteProductId }, updatePreferences } = useAppData();
  const { account } = useAccount();
  const favourite = useMemo(() => favouriteOf(entries, products, favouriteProductId), [entries, products, favouriteProductId]);
  const choose = () => router.push({ pathname: '/log', params: { favourite: '1' } });
  return (
    <Section title="Favourite drink">
      {favourite ? <DrinkBanner product={favourite.product} /> : null}
      <Text variant="small" tone="textMuted">
        {!favourite
          ? 'Log a few drinks and the one you have most shows up here, or pick one yourself.'
          : favourite.picked
            ? `You picked this one${account ? '. Friends can see it if it is in the catalogue' : ''}.`
            : `The one you log most, ${plural(favourite.count, 'time')}. ${account ? 'Only you see it, unless you pick a favourite yourself.' : ''}`}
      </Text>
      <View style={{ gap: space.sm }}>
        <Button label={favourite?.picked ? 'Pick another drink' : 'Pick my favourite'} kind="secondary" icon="heart-outline" onPress={choose} />
        {favourite?.picked ? (
          <Button label="Use the one I log most" kind="secondary" onPress={() => updatePreferences({ favouriteProductId: null })} />
        ) : null}
      </View>
    </Section>
  );
}
