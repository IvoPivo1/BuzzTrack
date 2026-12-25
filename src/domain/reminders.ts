/** What this phone may remind its owner of. Kept on the phone, because permission is given per phone. */
export interface ReminderSettings {
  daily: boolean;
  /** HH:mm on the phone's own clock. */
  dailyTime: string;
  wrapped: boolean;
}

export const DEFAULT_REMINDERS: ReminderSettings = { daily: false, dailyTime: '20:00', wrapped: false };

export interface PlannedReminder {
  id: 'daily' | 'wrapped';
  title: string;
  body: string;
  /** Route that a tap opens. */
  route: '/log' | '/wrapped';
  at: { kind: 'daily'; hour: number; minute: number } | { kind: 'yearly'; month: number; day: number; hour: number; minute: number };
}

/** The texts ask to log, never to drink. */
export function planReminders({ daily, dailyTime, wrapped }: ReminderSettings): PlannedReminder[] {
  const [hour, minute] = dailyTime.split(':').map(Number);
  const plan: PlannedReminder[] = [];
  if (daily) {
    plan.push({
      id: 'daily', title: 'Is your log up to date?', body: 'Add anything you had today. Nothing to add is fine too.', route: '/log',
      at: { kind: 'daily', hour, minute },
    });
  }
  if (wrapped) {
    plan.push({
      id: 'wrapped', title: 'Your year is complete', body: 'See your Energy Wrapped for the year that just ended.', route: '/wrapped',
      // Months count from 0.
      at: { kind: 'yearly', month: 0, day: 1, hour: 12, minute: 0 },
    });
  }
  return plan;
}

/** Moves a clock time, staying within the day. */
export function shiftTime(time: string, minutes: number): string {
  const [h, m] = time.split(':').map(Number);
  const total = (h * 60 + m + minutes + 1440) % 1440;
  return `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`;
}
