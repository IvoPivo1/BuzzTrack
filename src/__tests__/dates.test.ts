import { addDays, addMonths, dayLabel, daysInclusive, daysInMonth, parseTime, startOfWeek, weekdayIndex } from '@/domain/dates';

test('weeks start on Monday, across a year boundary', () => {
  expect(weekdayIndex('2026-12-25')).toBe(4); // Friday
  expect(startOfWeek('2027-01-01')).toBe('2026-12-28');
  expect(startOfWeek('2026-12-28')).toBe('2026-12-28');
});

test('day arithmetic survives daylight saving and leap days', () => {
  expect(addDays('2026-03-28', 2)).toBe('2026-03-30');
  expect(addDays('2026-10-24', 2)).toBe('2026-10-26');
  expect(addDays('2028-02-28', 1)).toBe('2028-02-29');
  expect(daysInclusive('2026-01-01', '2026-12-31')).toBe(365);
  expect(daysInMonth('2028-02')).toBe(29);
});

test('months roll over years in both directions', () => {
  expect(addMonths('2026-12', 1)).toBe('2027-01');
  expect(addMonths('2026-01', -1)).toBe('2025-12');
  expect(addMonths('2026-03', -5)).toBe('2025-10');
});

test('labels', () => {
  expect(dayLabel('2026-12-25', '2026-12-25')).toBe('Today');
  expect(dayLabel('2026-12-24', '2026-12-25')).toBe('Yesterday');
  expect(dayLabel('2025-12-24', '2026-12-25')).toBe('Wed 24 Dec 2025');
});

test.each([['9:05', '09:05'], ['0905', '09:05'], ['23.59', '23:59'], ['24:00', null], ['12:60', null], ['', null]])(
  'parseTime(%s)', (input, expected) => expect(parseTime(input)).toBe(expected),
);
