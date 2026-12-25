import { DEFAULT_REMINDERS, type ReminderSettings } from '@/domain/reminders';

/** A browser can't schedule reminders, so the profile leaves the section out. */
export const canRemind = false;
export const loadReminders = async (): Promise<ReminderSettings> => DEFAULT_REMINDERS;
export const remindersAllowed = async () => false;
export const saveReminders = async (_: ReminderSettings): Promise<'saved' | 'denied'> => 'denied';
export const cancelReminders = async () => undefined;
export const onReminderTap = async (_: (route: string) => void) => undefined;
