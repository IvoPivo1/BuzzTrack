import { Rubik_400Regular } from '@expo-google-fonts/rubik/400Regular';
import { Rubik_500Medium } from '@expo-google-fonts/rubik/500Medium';
import { Rubik_600SemiBold } from '@expo-google-fonts/rubik/600SemiBold';
import { Unbounded_700Bold } from '@expo-google-fonts/unbounded/700Bold';
import { Unbounded_800ExtraBold } from '@expo-google-fonts/unbounded/800ExtraBold';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import * as SystemUI from 'expo-system-ui';
import { useEffect } from 'react';
import { View } from 'react-native';

import { EmptyState } from '@/components/ui/EmptyState';
import { ToastHost } from '@/components/ui/ToastHost';
import { DiscoveryHost } from '@/features/collection/DiscoveryHost';
import { ReminderLinks } from '@/features/reminders/ReminderLinks';
import { WidgetSync } from '@/features/widgets/WidgetSync';
import { AccountProvider } from '@/state/Account';
import { AppDataProvider, useAppData } from '@/state/AppData';
import { DiscoveryProvider, useDiscovery } from '@/state/Discovery';
import { ToastProvider } from '@/state/Toast';
import { useTheme } from '@/theme/useTheme';

SplashScreen.preventAutoHideAsync().catch(() => undefined);

export default function RootLayout() {
  return (
    <ToastProvider>
      <AccountProvider>
        <AppDataProvider>
          <DiscoveryProvider>
            <App />
          </DiscoveryProvider>
        </AppDataProvider>
      </AccountProvider>
    </ToastProvider>
  );
}

function App() {
  const { status, retry } = useAppData();
  const { discovery } = useDiscovery();
  const theme = useTheme();
  const [fontsLoaded, fontError] = useFonts({
    Rubik_400Regular, Rubik_500Medium, Rubik_600SemiBold, Unbounded_700Bold, Unbounded_800ExtraBold,
  });
  // A failed font download falls back to the system font instead of blocking the app.
  const ready = (fontsLoaded || fontError !== null) && status !== 'loading';

  useEffect(() => {
    if (ready) SplashScreen.hideAsync().catch(() => undefined);
  }, [ready]);
  useEffect(() => {
    SystemUI.setBackgroundColorAsync(theme.background).catch(() => undefined);
  }, [theme.background]);

  // The splash screen is still up, so there is nothing to draw yet.
  if (!ready) return null;

  if (status === 'error') {
    return (
      <View style={{ flex: 1, justifyContent: 'center', backgroundColor: theme.background }}>
        <EmptyState
          title="Your drinks couldn't be opened"
          message="Nothing has been deleted. Try again, and restart the phone if it keeps happening."
          action={{ label: 'Try again', onPress: retry }}
        />
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: theme.background }}>
      <StatusBar style={theme.scheme === 'dark' ? 'light' : 'dark'} />
      {/* Screen readers must not wander behind the celebration. */}
      <View
        style={{ flex: 1 }}
        accessibilityElementsHidden={discovery !== null}
        importantForAccessibility={discovery ? 'no-hide-descendants' : 'auto'}>
        <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: theme.background } }}>
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="profile" />
          <Stack.Screen name="privacy" />
          <Stack.Screen name="friends/index" />
          <Stack.Screen name="friends/[id]" />
          <Stack.Screen name="compare" />
          <Stack.Screen name="wrapped/index" />
          <Stack.Screen name="wrapped/[year]" options={{ presentation: 'fullScreenModal', animation: 'fade' }} />
          <Stack.Screen name="account" options={{ presentation: 'modal' }} />
          <Stack.Screen name="scan" options={{ presentation: 'fullScreenModal' }} />
          <Stack.Screen name="log/index" options={{ presentation: 'modal' }} />
          <Stack.Screen name="log/[productId]" options={{ presentation: 'modal' }} />
          <Stack.Screen name="entry/[id]" options={{ presentation: 'modal' }} />
          <Stack.Screen name="collected/[key]" options={{ presentation: 'modal' }} />
          <Stack.Screen name="missing-drink" options={{ presentation: 'modal' }} />
          <Stack.Screen name="my-drink" options={{ presentation: 'modal' }} />
        </Stack>
      </View>
      <ReminderLinks />
      <WidgetSync />
      <DiscoveryHost />
      <ToastHost />
    </View>
  );
}
