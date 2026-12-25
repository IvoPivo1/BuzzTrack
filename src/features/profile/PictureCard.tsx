import { useState } from 'react';
import { View } from 'react-native';

import { Button } from '@/components/ui/Button';
import { useToast } from '@/state/Toast';
import { space } from '@/theme/tokens';
import { useTheme } from '@/theme/useTheme';

import { Avatar } from './Avatar';
import { pickAvatar } from './avatarPhoto';

interface Props {
  avatar: string | null;
  onChange: (avatar: string | null) => void;
}

/** The profile picture with what can be done to it. */
export function PictureCard({ avatar, onChange }: Props) {
  const theme = useTheme();
  const { showToast } = useToast();
  const [busy, setBusy] = useState(false);

  const choose = async () => {
    setBusy(true);
    try {
      const picked = await pickAvatar();
      if (picked) onChange(picked);
    } catch {
      showToast({ text: "That photo couldn't be used", detail: 'Try another one' });
    } finally {
      setBusy(false);
    }
  };

  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.lg }}>
      <Avatar uri={avatar} size={88} background={theme.sunken} color={theme.textMuted} />
      <View style={{ flex: 1, gap: space.sm }}>
        <Button label={avatar ? 'Change picture' : 'Add a picture'} kind="secondary" disabled={busy} onPress={() => void choose()} style={{ minHeight: 44 }} />
        {avatar ? <Button label="Remove picture" kind="secondary" onPress={() => onChange(null)} style={{ minHeight: 44 }} /> : null}
      </View>
    </View>
  );
}
