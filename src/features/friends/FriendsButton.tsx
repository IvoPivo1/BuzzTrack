import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { countFriendRequests } from '@/cloud/friends';
import { IconButton } from '@/components/ui/IconButton';
import { Text } from '@/components/ui/Text';
import { plural } from '@/domain/format';
import { useAccount } from '@/state/Account';
import { brand, onBrand } from '@/theme/tokens';

import { useOnline } from './useOnline';

const open = () => router.push('/friends');

/** The way to the friends screen, with the number of requests waiting for an answer. */
export function FriendsButton() {
  const { available, account } = useAccount();
  if (!available) return null;
  // The key forgets the number when someone else signs in.
  return account ? <WithRequests key={account.id} /> : <Plain requests={0} />;
}

function WithRequests() {
  // Without a connection there is simply no number.
  const { data } = useOnline(countFriendRequests);
  return <Plain requests={data ?? 0} />;
}

function Plain({ requests }: { requests: number }) {
  return (
    <View>
      <IconButton
        icon="people" label={requests > 0 ? `Friends, ${plural(requests, 'request')} waiting` : 'Friends'}
        background={onBrand} color={brand.lime} onPress={open}
      />
      {requests > 0 ? (
        <View pointerEvents="none" style={styles.badge}>
          <Text variant="small" color={onBrand} maxFontSizeMultiplier={1}>
            {requests > 9 ? '9+' : requests}
          </Text>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    position: 'absolute', top: -5, right: -5, minWidth: 22, height: 22, borderRadius: 11, paddingHorizontal: 5,
    alignItems: 'center', justifyContent: 'center', backgroundColor: brand.orange,
  },
});
