import { useState } from 'react';
import { View } from 'react-native';

import { blockPerson } from '@/cloud/friends';
import { Chip } from '@/components/ui/Chip';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { Tappable } from '@/components/ui/Tappable';
import { Text } from '@/components/ui/Text';
import { friendName, type Friend, type ReportReason } from '@/domain/friends';
import { useToast } from '@/state/Toast';
import { space } from '@/theme/tokens';

const REASONS: readonly { value: ReportReason; label: string }[] = [
  { value: 'name', label: 'Their name' }, { value: 'picture', label: 'Their picture' }, { value: 'other', label: 'Something else' },
];

interface Props {
  person: Friend;
  disabled: boolean;
  /** The person is gone from the list now. */
  onBlocked: () => void;
}

/** Blocks someone, and reports them when a reason is chosen. */
export function ReportButton({ person, disabled, onBlocked }: Props) {
  const { showToast } = useToast();
  const [asking, setAsking] = useState(false);
  const [reason, setReason] = useState<ReportReason | null>(null);
  const [busy, setBusy] = useState(false);
  const name = friendName(person);
  // Pictures are only shown between friends.
  const reasons = person.state === 'friend' ? REASONS : REASONS.filter((r) => r.value !== 'picture');

  const block = async () => {
    setAsking(false);
    setBusy(true);
    try {
      const done = await blockPerson(person.id, reason);
      showToast(
        !done ? { text: `${name} is no longer in your list` }
        : reason ? { text: `${name} is reported and blocked`, detail: 'Thank you. We will look at it.' }
        : { text: `${name} is blocked` },
      );
      onBlocked();
    } catch {
      showToast({ text: "That didn't reach the server", detail: 'Check your internet and try again' });
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <Tappable
        hitSlop={10} disabled={disabled || busy} accessibilityLabel={`Report or block ${name}`}
        onPress={() => {
          setReason(null);
          setAsking(true);
        }}
        style={{ alignSelf: 'center', paddingVertical: space.xs }}>
        <Text variant="label" tone="textMuted">
          Report or block
        </Text>
      </Tappable>
      <ConfirmDialog
        visible={asking}
        title={`Block ${name}?`}
        message="You stop seeing each other, and they can't send you a request again. They aren't told. If something is wrong, choose what it is and we will look at it."
        confirmLabel={reason ? 'Report and block' : 'Block'}
        onCancel={() => setAsking(false)}
        onConfirm={() => void block()}>
        <View accessibilityLabel="What is wrong" style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
          {reasons.map((r) => (
            <Chip key={r.value} label={r.label} selected={reason === r.value} onPress={() => setReason(reason === r.value ? null : r.value)} />
          ))}
        </View>
      </ConfirmDialog>
    </>
  );
}
