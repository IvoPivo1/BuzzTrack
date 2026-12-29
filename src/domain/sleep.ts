import { daysInclusive } from './dates';
import type { DrinkEntry } from './types';

/** Caffeine taken six hours before bed still shortened sleep in a study (Drake and others, 2013, J Clin Sleep Med). */
export const SLEEP_HOURS = 6;
/** EFSA's 2015 opinion: about 100 mg close to bedtime can make it harder to fall asleep and shorten sleep in some adults. */
export const SLEEP_CAFFEINE_MG = 100;
/** Someone still up after their bedtime is warned for this long. Later than that it is a new day. */
const HOURS_AFTER = 4;

const DAY = 1440;
type Drink = Pick<DrinkEntry, 'localDate' | 'localTime' | 'caffeineMg'>;

const minuteOf = (time: string) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3, 5));
/** Minutes on the clock where the drink was had, counted from one fixed day. */
const placeOf = (e: Drink) => daysInclusive('2000-01-01', e.localDate) * DAY + minuteOf(e.localTime);

/**
 * Whether a drink may keep someone awake: it is close to bedtime, and together with the hours before it
 * holds enough caffeine. Never claimed for a drink whose caffeine isn't known.
 */
export function mayDisturbSleep(drink: Drink, before: readonly Drink[], bedtime: string | null): boolean {
  if (bedtime === null || !drink.caffeineMg) return false;
  const untilBed = (minuteOf(bedtime) - minuteOf(drink.localTime) + DAY) % DAY;
  const sinceBed = (DAY - untilBed) % DAY;
  if (untilBed >= SLEEP_HOURS * 60 && sinceBed > HOURS_AFTER * 60) return false;
  const at = placeOf(drink);
  const recent = before.reduce((sum, e) => {
    const ago = at - placeOf(e);
    return ago >= 0 && ago < SLEEP_HOURS * 60 ? sum + (e.caffeineMg ?? 0) : sum;
  }, 0);
  return recent + drink.caffeineMg >= SLEEP_CAFFEINE_MG;
}
