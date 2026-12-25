import type { CollectedProduct } from './collection';

/**
 * Achievements reward finding different drinks. None may ever count how many drinks or how
 * much caffeine someone had. The database works them out the same way
 * (supabase/migrations/*_achievements.sql). Change both together.
 */
export interface Achievement {
  id: string;
  title: string;
  rule: string;
  counts: 'products' | 'brands' | 'monster';
  goal: number;
}

export const ACHIEVEMENTS: readonly Achievement[] = [
  { id: 'first-discovery', title: 'First Discovery', rule: 'Find your first drink', counts: 'products', goal: 1 },
  { id: 'brand-explorer', title: 'Brand Explorer', rule: 'Find drinks from 5 brands', counts: 'brands', goal: 5 },
  { id: 'monster-collector', title: 'Monster Collector', rule: 'Find 10 different Monster drinks', counts: 'monster', goal: 10 },
  { id: 'variety-hunter', title: 'Variety Hunter', rule: 'Find 25 different drinks', counts: 'products', goal: 25 },
  { id: 'energy-expert', title: 'Energy Expert', rule: 'Find 50 different drinks', counts: 'products', goal: 50 },
  { id: 'collector', title: 'Collector', rule: 'Find 100 different drinks', counts: 'products', goal: 100 },
];

export interface AchievementProgress extends Achievement {
  /** Never more than the goal. */
  progress: number;
  /** Day of the find that reached the goal, or null while it is locked. */
  unlockedOn: string | null;
}

export function achievementProgress(items: readonly CollectedProduct[]): AchievementProgress[] {
  const oldestFirst = [...items].sort((a, b) => a.firstAt.localeCompare(b.firstAt));
  const seenBrands = new Set<string>();
  const steps: Record<Achievement['counts'], CollectedProduct[]> = {
    products: oldestFirst,
    monster: oldestFirst.filter((i) => i.product.brand === 'Monster Energy'),
    brands: oldestFirst.filter(({ product: { brand } }) => !seenBrands.has(brand) && seenBrands.add(brand)),
  };
  return ACHIEVEMENTS.map((a) => ({
    ...a,
    progress: Math.min(a.goal, steps[a.counts].length),
    unlockedOn: steps[a.counts][a.goal - 1]?.firstDate ?? null,
  }));
}
