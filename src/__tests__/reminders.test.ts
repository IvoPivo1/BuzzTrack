import { DEFAULT_REMINDERS, planReminders, shiftTime } from '@/domain/reminders';

test('nothing is planned until someone turns it on', () => {
  expect(planReminders(DEFAULT_REMINDERS)).toEqual([]);
});

test('the daily reminder follows the chosen time and the yearly one comes on 1 January', () => {
  const plan = planReminders({ daily: true, dailyTime: '07:30', wrapped: true });
  expect(plan.map((p) => p.at)).toEqual([
    { kind: 'daily', hour: 7, minute: 30 },
    { kind: 'yearly', month: 0, day: 1, hour: 12, minute: 0 },
  ]);
});

test('the time wraps around midnight', () => {
  expect(shiftTime('23:30', 30)).toBe('00:00');
  expect(shiftTime('00:00', -30)).toBe('23:30');
});
