import { Platform } from 'react-native';

import { readJson, writeJson } from '@/data/storage';
import { DEFAULT_REMINDERS, planReminders, type PlannedReminder, type ReminderSettings } from '@/domain/reminders';

const KEY = 'buzztrack/reminders';
const CHANNEL = 'reminders';

export const canRemind = true;

/** Loaded on demand: most people never turn reminders on, and in Expo Go the package prints warnings. */
const load = () => import('expo-notifications');

export const loadReminders = async (): Promise<ReminderSettings> => ({
  ...DEFAULT_REMINDERS, ...(await readJson<Partial<ReminderSettings>>(KEY, {})),
});

type Permissions = Awaited<ReturnType<Awaited<ReturnType<typeof load>>['getPermissionsAsync']>>;
const allowed = (permissions: Permissions) => permissions.granted || (permissions.ios?.status ?? 0) >= 2;

/** Whether the phone still shows our notifications. It can be switched off in the phone's settings at any time. */
export async function remindersAllowed(): Promise<boolean> {
  return allowed(await (await load()).getPermissionsAsync());
}

/** Android asks for permission only once a channel exists. */
async function askPermission(): Promise<boolean> {
  const { AndroidImportance, getPermissionsAsync, requestPermissionsAsync, setNotificationChannelAsync } = await load();
  if (Platform.OS === 'android') {
    await setNotificationChannelAsync(CHANNEL, { name: 'Reminders', importance: AndroidImportance.DEFAULT });
  }
  if (allowed(await getPermissionsAsync())) return true;
  return allowed(await requestPermissionsAsync({ ios: { allowAlert: true, allowSound: true, allowBadge: false } }));
}

async function schedule({ id, title, body, route, at }: PlannedReminder) {
  const { scheduleNotificationAsync, SchedulableTriggerInputTypes: Types } = await load();
  await scheduleNotificationAsync({
    identifier: id,
    content: { title, body, data: { route } },
    trigger:
      at.kind === 'daily'
        ? { type: Types.DAILY, hour: at.hour, minute: at.minute, channelId: CHANNEL }
        : { type: Types.YEARLY, month: at.month, day: at.day, hour: at.hour, minute: at.minute, channelId: CHANNEL },
  });
}

/** Makes the phone's schedule match the settings. Nothing changes when permission is refused. */
export async function saveReminders(settings: ReminderSettings): Promise<'saved' | 'denied'> {
  const plan = planReminders(settings);
  if (plan.length > 0 && !(await askPermission())) return 'denied';
  await (await load()).cancelAllScheduledNotificationsAsync();
  for (const reminder of plan) await schedule(reminder);
  await writeJson(KEY, settings);
  if (plan.length > 0) await listen();
  return 'saved';
}

export async function cancelReminders(): Promise<void> {
  const { daily, wrapped } = await loadReminders();
  if (daily || wrapped) await saveReminders(DEFAULT_REMINDERS);
}

let openRoute: ((route: string) => void) | null = null;
let listening = false;

/** Starts following taps, once. Called when a reminder exists, so the package isn't loaded for nothing. */
async function listen(): Promise<void> {
  if (listening) return;
  listening = true;
  const { addNotificationResponseReceivedListener, clearLastNotificationResponse, getLastNotificationResponse } = await load();
  const follow = (response: ReturnType<typeof getLastNotificationResponse>) => {
    const route = response?.notification.request.content.data?.route;
    if (typeof route !== 'string') return;
    clearLastNotificationResponse();
    openRoute?.(route);
  };
  // The tap that started the app came before anyone was listening.
  follow(getLastNotificationResponse());
  addNotificationResponseReceivedListener(follow);
}

/** Calls `open` with the route of a reminder that was tapped, also when the tap started the app. */
export async function onReminderTap(open: (route: string) => void): Promise<void> {
  openRoute = open;
  const { daily, wrapped } = await loadReminders();
  if (daily || wrapped) await listen();
}
