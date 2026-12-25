import { useState } from 'react';
import { View } from 'react-native';

import { APP_NAME, WEB_ADDRESS } from '@/appName';
import { newFriendCode } from '@/cloud/friends';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { Tappable } from '@/components/ui/Tappable';
import { Text } from '@/components/ui/Text';
import { formatFriendCode, friendLink } from '@/domain/friends';
import { useToast } from '@/state/Toast';
import { brand, onBrand, space } from '@/theme/tokens';

import { shareInvite } from './shareInvite';

/** The user's own code, to pass on. */
export function InviteCard({ code, onChange }: { code: string; onChange: () => Promise<void> }) {
  const { showToast } = useToast();
  const [asking, setAsking] = useState(false);
  const shown = formatFriendCode(code);

  const share = async () => {
    try {
      const result = await shareInvite(`Add me on ${APP_NAME}: ${friendLink(WEB_ADDRESS, code)}\nMy friend code is ${shown}`);
      if (result === 'copied') showToast({ text: 'Invite copied', detail: 'Paste it in a message to your friend' });
    } catch {
      showToast({ text: "The invite couldn't be shared", detail: `Send your friend the code ${shown} instead` });
    }
  };

  const replace = async () => {
    setAsking(false);
    try {
      await newFriendCode();
      await onChange();
      showToast({ text: 'You have a new code' });
    } catch {
      showToast({ text: "Your code couldn't be changed", detail: 'Check your internet and try again' });
    }
  };

  return (
    <Card style={{ backgroundColor: brand.blue, padding: space.xl }}>
      <View accessible accessibilityLabel={`Your friend code, ${code.split('').join(' ')}`}>
        <Text variant="label" color={onBrand}>
          Your friend code
        </Text>
        <Text variant="figure" color={onBrand} selectable numberOfLines={1} adjustsFontSizeToFit>
          {shown}
        </Text>
      </View>
      <Text color={onBrand}>Whoever has it can see your name and send you a request. You decide who becomes a friend.</Text>
      <Button label="Invite a friend" icon="share-outline" onPress={() => void share()} />
      <Tappable hitSlop={10} onPress={() => setAsking(true)} style={{ alignSelf: 'center', paddingVertical: space.xs }}>
        <Text variant="label" color={onBrand}>
          Get a new code
        </Text>
      </Tappable>
      <ConfirmDialog
        visible={asking}
        title="Get a new code?"
        message="Your old code and the links you sent stop working. The friends you have stay."
        confirmLabel="Get a new code"
        onCancel={() => setAsking(false)}
        onConfirm={() => void replace()}
      />
    </Card>
  );
}
