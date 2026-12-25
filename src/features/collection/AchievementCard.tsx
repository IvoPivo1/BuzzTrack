import { View } from 'react-native';

import { ProgressBar } from '@/components/ui/ProgressBar';
import { Text } from '@/components/ui/Text';
import type { AchievementProgress } from '@/domain/achievements';
import { dayLabel } from '@/domain/dates';
import { radius, space } from '@/theme/tokens';
import { useTheme } from '@/theme/useTheme';

import { Badge } from './Badge';

export function AchievementCard({ achievement, today }: { achievement: AchievementProgress; today: string }) {
  const theme = useTheme();
  const { title, rule, progress, goal, unlockedOn } = achievement;
  return (
    <View
      accessible
      accessibilityLabel={`${title}. ${rule}. ${unlockedOn ? `Unlocked ${dayLabel(unlockedOn, today)}` : `${progress} of ${goal}`}`}
      style={{ flexDirection: 'row', alignItems: 'center', gap: space.lg, backgroundColor: theme.surface, borderRadius: radius.card, padding: space.lg }}>
      <Badge achievement={achievement} size={68} />
      <View style={{ flex: 1, gap: 2 }}>
        <Text variant="strong">{title}</Text>
        <Text variant="small" tone="textMuted">
          {rule}
        </Text>
        {unlockedOn ? (
          <Text variant="small">Unlocked {dayLabel(unlockedOn, today)}</Text>
        ) : (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md, marginTop: space.xs }}>
            <View style={{ flex: 1 }}>
              <ProgressBar value={progress / goal} color={theme.mark} track={theme.sunken} height={8} />
            </View>
            <Text variant="small">
              {progress} of {goal}
            </Text>
          </View>
        )}
      </View>
    </View>
  );
}
