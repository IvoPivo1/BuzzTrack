import { APP_NAME } from '@/appName';
import { IconButton } from '@/components/ui/IconButton';
import { Screen } from '@/components/ui/Screen';
import { Section } from '@/components/ui/Section';
import { Text } from '@/components/ui/Text';
import { privacyPolicy, PRIVACY_UPDATED } from '@/domain/privacy';
import { goBack } from '@/navigation';

export default function Privacy() {
  return (
    <Screen title="Your data" action={<IconButton icon="close" label="Close" onPress={goBack} />}>
      {privacyPolicy(APP_NAME).map(({ title, text }) => (
        <Section key={title} title={title}>
          {text.map((paragraph) => (
            <Text key={paragraph}>{paragraph}</Text>
          ))}
        </Section>
      ))}
      <Text variant="small" tone="textMuted">
        Updated {PRIVACY_UPDATED}
      </Text>
    </Screen>
  );
}
