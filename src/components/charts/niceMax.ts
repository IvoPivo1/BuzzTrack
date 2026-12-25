const STEPS = [1, 2, 3, 4, 5, 6, 8, 10];

/** Smallest round number at or above the highest value, so the axis has a readable top. */
export function niceMax(highest: number): number {
  if (highest <= 0) return 1;
  const unit = 10 ** Math.floor(Math.log10(highest));
  const step = STEPS.find((s) => s * unit >= highest - 1e-9) ?? 10;
  return step * unit;
}
