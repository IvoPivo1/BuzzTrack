import { Card } from '@/components/ui/Card';
import { Section } from '@/components/ui/Section';
import { SwitchRow } from '@/components/ui/SwitchRow';
import { useAppData } from '@/state/AppData';
import { haptics } from '@/theme/haptics';

/** Both are off until someone turns them on. */
export function SharingSection() {
  const { preferences: { shareToday, shareRatings }, updatePreferences } = useAppData();
  const change = (patch: { shareToday?: boolean; shareRatings?: boolean }) => {
    haptics.tap();
    updatePreferences(patch);
  };
  return (
    <Section title="What you share">
      <Card>
        <SwitchRow
          label="My drinks of today" hint="Friends see which ones and can react. Not when, and it's gone tomorrow" value={shareToday}
          onChange={(on) => change({ shareToday: on })}
        />
        <SwitchRow
          label="My star ratings" hint="Friends see your stars on a drink's page" value={shareRatings}
          onChange={(on) => change({ shareRatings: on })}
        />
      </Card>
    </Section>
  );
}
