import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { DrinkFields } from '@/components/forms/DrinkFields';
import { useDrinkForm } from '@/components/forms/useDrinkForm';
import { Button } from '@/components/ui/Button';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { EmptyState } from '@/components/ui/EmptyState';
import { Sheet } from '@/components/ui/Sheet';
import { dayLabel } from '@/domain/dates';
import type { DrinkEntry } from '@/domain/types';
import { DrinkBanner } from '@/features/DrinkBanner';
import { RatingSection } from '@/features/RatingSection';
import { goBack } from '@/navigation';
import { useAppData } from '@/state/AppData';
import { useToast } from '@/state/Toast';
import { useToday } from '@/state/useToday';
import { haptics } from '@/theme/haptics';
import { space } from '@/theme/tokens';

export default function EditEntry() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { entries } = useAppData();
  const entry = entries.find((e) => e.id === id);
  if (!entry) {
    return (
      <Sheet title="Edit drink">
        <EmptyState title="This drink was deleted" message="There is nothing left to edit." action={{ label: 'Close', onPress: goBack }} />
      </Sheet>
    );
  }
  // A new product brings new size and caffeine values, so the form starts over.
  return <EditForm key={`${entry.id}-${entry.productId}`} entry={entry} />;
}

function EditForm({ entry }: { entry: DrinkEntry }) {
  const today = useToday();
  const { preferences, updateEntry, deleteEntry, restoreEntry } = useAppData();
  const { showToast } = useToast();
  const [asking, setAsking] = useState(false);
  const form = useDrinkForm(entry, entry);

  const save = () => {
    const draft = form.submit(today);
    if (!draft) return;
    updateEntry(entry.id, draft);
    haptics.success();
    showToast({ text: 'Changes saved' });
    goBack();
  };

  const remove = () => {
    setAsking(false);
    haptics.warn();
    goBack();
    deleteEntry(entry.id);
    showToast({ text: `Deleted ${entry.product.name}`, action: { label: 'Undo', onPress: () => restoreEntry(entry) } });
  };

  return (
    <Sheet title="Edit drink" footer={<Button label="Save changes" onPress={save} />}>
      <View style={{ gap: space.md }}>
        <DrinkBanner product={entry.product} />
        <Button
          label="Change drink"
          kind="secondary"
          icon="swap-horizontal"
          onPress={() => router.push({ pathname: '/log', params: { replace: entry.id } })}
        />
      </View>
      {entry.productId !== null && !entry.isSample ? <RatingSection productId={entry.productId} /> : null}
      <DrinkFields form={form} today={today} currency={entry.price === null ? preferences.currency : entry.currency} />
      <Button label="Delete drink" kind="danger" icon="trash-outline" onPress={() => setAsking(true)} />
      <ConfirmDialog
        visible={asking}
        title="Delete this drink?"
        message={`${entry.product.name} (${dayLabel(entry.localDate, today)}, ${entry.localTime}) will leave your history and statistics.`}
        confirmLabel="Delete drink"
        onCancel={() => setAsking(false)}
        onConfirm={remove}
      />
    </Sheet>
  );
}
