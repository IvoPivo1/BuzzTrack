import { mayDisturbSleep } from '@/domain/sleep';

const drink = (localTime: string, caffeineMg: number | null = 160, localDate = '2026-12-10') => ({ localDate, localTime, caffeineMg });
const warned = (time: string, bedtime: string | null = '23:00') => mayDisturbSleep(drink(time), [], bedtime);

test('only drinks close to bedtime get a warning', () => {
  expect(['08:00', '17:00', '17:01', '22:59', '23:00', '02:59', '03:01'].map((t) => warned(t))).toEqual([false, false, true, true, true, true, false]);
  expect(['18:30', '19:00', '00:30'].map((t) => warned(t, '00:30'))).toEqual([false, true, true]);
  expect(warned('22:00', null)).toBe(false);
});

test('small amounts count together with what came shortly before', () => {
  const small = drink('19:00', 80);
  expect(mayDisturbSleep(small, [], '23:00')).toBe(false);
  expect(mayDisturbSleep(small, [drink('14:00', 80)], '23:00')).toBe(true);
  expect(mayDisturbSleep(small, [drink('12:00', 80)], '23:00')).toBe(false);
  expect(mayDisturbSleep(small, [drink('18:00', 80, '2026-12-09')], '23:00')).toBe(false);
  expect(mayDisturbSleep(drink('00:30', 80, '2026-12-11'), [drink('22:00', 80)], '23:00')).toBe(true);
});

test('nothing is claimed without caffeine', () => {
  expect(mayDisturbSleep(drink('22:00', null), [drink('21:00')], '23:00')).toBe(false);
  expect(mayDisturbSleep(drink('22:00', 0), [drink('21:00')], '23:00')).toBe(false);
});
