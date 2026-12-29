import { toDateKey } from './dates';
import { formatNumber, plural } from './format';
import { totals } from './stats';
import type { DrinkEntry } from './types';

/** Finished texts, because the widget itself can't use the app's code. Never null: iOS can't store that for a widget. */
export type TodayWidgetProps = {
  drinks: string;
  /** "drink" or "drinks" */
  unit: string;
  /** "320 mg caffeine", or what can be said when a drink has no value. */
  caffeine: string;
  /** One line for the slot above the clock. */
  line: string;
};

export interface WidgetMoment {
  date: Date;
  props: TodayWidgetProps;
}

function describe(entries: readonly DrinkEntry[]): TodayWidgetProps {
  const { drinks, caffeineMg, unknownCaffeine } = totals(entries);
  const known = `${formatNumber(caffeineMg)} mg`;
  const caffeine = unknownCaffeine === 0 ? `${known} caffeine` : caffeineMg > 0 ? `At least ${known}` : 'Caffeine unknown';
  return { drinks: String(drinks), unit: drinks === 1 ? 'drink' : 'drinks', caffeine, line: `${plural(drinks, 'drink')}, ${caffeine.replace(' caffeine', '').toLowerCase()}` };
}

const EMPTY_AGAIN_DAYS = 30;

/**
 * What the widget shows now, and that it starts over at midnight although nobody opens the app.
 * iOS asks for more after the last moment, so the same empty day is added once more, far ahead.
 */
export function widgetMoments(entries: readonly DrinkEntry[], now: Date): WidgetMoment[] {
  const today = toDateKey(now);
  const midnightIn = (days: number) => new Date(now.getFullYear(), now.getMonth(), now.getDate() + days);
  const empty = describe([]);
  return [
    { date: now, props: describe(entries.filter((e) => e.localDate === today)) },
    { date: midnightIn(1), props: empty },
    { date: midnightIn(EMPTY_AGAIN_DAYS), props: empty },
  ];
}
