import { useState } from 'react';

import { parseTime, toTimeKey } from '@/domain/dates';
import { parseAmount } from '@/domain/format';
import { scaleCaffeine } from '@/domain/products';
import type { Product } from '@/domain/types';
import type { DrinkDraft } from '@/state/entryActions';

const text = (n: number | null) => (n === null ? '' : String(n));

/** 17.9 is shown as 17.90, the way prices are written. */
export const priceText = (n: number | null) => (n === null || Number.isInteger(n) ? text(n) : n.toFixed(2));

export const LIMITS = { volumeMl: 2000, caffeineMg: 1000, price: 10_000 } as const;

type Strength = Pick<Product, 'caffeineMg' | 'volumeMl'>;

export interface DrinkFormErrors {
  volume?: string;
  caffeine?: string;
  price?: string;
  time?: string;
}

export function validateDrink(
  form: { volume: string; caffeine: string; price: string; time: string; date: string },
  today: string,
  nowTime: string,
): { errors: DrinkFormErrors; draft: Omit<DrinkDraft, 'note'> | null } {
  const errors: DrinkFormErrors = {};
  const volumeMl = parseAmount(form.volume);
  const caffeineMg = parseAmount(form.caffeine);
  const price = parseAmount(form.price);
  const localTime = parseTime(form.time);

  if (volumeMl == null || volumeMl <= 0) errors.volume = 'Enter the can size in ml, like 330';
  else if (volumeMl > LIMITS.volumeMl) errors.volume = `Enter ${LIMITS.volumeMl} ml or less`;
  if (caffeineMg === undefined) errors.caffeine = 'Use numbers only, like 160';
  else if (caffeineMg !== null && caffeineMg > LIMITS.caffeineMg) errors.caffeine = `Enter ${LIMITS.caffeineMg} mg or less`;
  if (price === undefined) errors.price = 'Use numbers only, like 17.90';
  else if (price !== null && price > LIMITS.price) errors.price = `Enter ${LIMITS.price} kr or less`;
  if (localTime === null) errors.time = 'Use 24-hour time, like 14:30';
  else if (form.date === today && localTime > nowTime) errors.time = "That time hasn't happened yet";

  if (Object.keys(errors).length > 0 || volumeMl == null || caffeineMg === undefined || price === undefined || localTime === null) {
    return { errors, draft: null };
  }
  return { errors, draft: { localDate: form.date, localTime, volumeMl, caffeineMg, price } };
}

/** Field state for logging or editing a drink. Text stays text until it is submitted. */
export function useDrinkForm(initial: DrinkDraft, strength: Strength) {
  const [volume, setVolumeText] = useState(text(initial.volumeMl));
  const [caffeine, setCaffeineText] = useState(text(initial.caffeineMg));
  const [price, setPrice] = useState(priceText(initial.price));
  const [date, setDate] = useState(initial.localDate);
  const [time, setTime] = useState(initial.localTime);
  const [note, setNote] = useState(initial.note);
  const [errors, setErrors] = useState<DrinkFormErrors>({});
  /** Once the user types a caffeine value, changing the size no longer replaces it. */
  const [caffeineTyped, setCaffeineTyped] = useState(false);

  const setVolume = (value: string) => {
    setVolumeText(value);
    const ml = parseAmount(value);
    if (!caffeineTyped && ml) setCaffeineText(text(scaleCaffeine(strength, ml)));
  };
  const setCaffeine = (value: string) => {
    setCaffeineTyped(true);
    setCaffeineText(value);
  };

  /** Returns the finished draft, or null after showing what to fix. */
  const submit = (today: string): DrinkDraft | null => {
    const result = validateDrink({ volume, caffeine, price, time, date }, today, toTimeKey(new Date()));
    setErrors(result.errors);
    return result.draft ? { ...result.draft, note: note.trim() } : null;
  };

  return {
    values: { volume, caffeine, price, date, time, note },
    errors, setVolume, setCaffeine, setPrice, setDate, setTime, setNote, submit,
  };
}

export type DrinkForm = ReturnType<typeof useDrinkForm>;
