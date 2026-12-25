/**
 * Starter catalogue for the Swedish market.
 *
 * The app starts from this list and then follows the `products` table in Supabase, where
 * products can be added without an app update. After changing it, run
 * `scripts/catalogue-sql.mjs` to make a migration with the same rows.
 *
 * Caffeine per can comes from two Swedish comparison tables, read 2026-12-25:
 *   https://energidrycker.se/jamfor/koffeintabell (updated 4 July 2026)
 *   https://flakportalen.se/nyheter/hur-mycket-koffein-ar-det-i-energidryck/
 * A null means neither table lists that product. The app then asks the user to
 * read the can rather than showing a guess. These are secondary sources: check
 * them against the manufacturers' labels before a public release.
 *
 * Checked against a second source on 2026-12-25: Red Bull 250 ml (redbull.com), Celsius Citron
 * Lime and NOCCO Focus Black Orange (apotea.se), NOCCO Caribbean (ocado.com). NOCCO also sells
 * a caffeine free "Caribbean BCAA+", which is not in this list. Prime Ice Pop has 140 mg in the
 * United Kingdom, but the Swedish can of Original has 99, so it stays unknown here.
 *
 * Prices are rough shelf prices in SEK, meant only as an editable starting point.
 * Can colours are our own illustration, not the brands' packaging.
 */
import type { CanPattern, Product, ProductCategory } from '@/domain/types';

interface Line {
  slug: string;
  brand: string;
  pattern: CanPattern;
  category: ProductCategory;
  volumeMl: number;
  priceSek: number;
}

/** slug, name, flavour, code, base colour, accent colour, caffeine per can in mg */
type Row = readonly [string, string, string, string, string, string, number | null];

function line(l: Line, rows: readonly Row[]): Product[] {
  return rows.map(([slug, name, flavour, code, base, accent, caffeineMg]) => ({
    id: `${l.slug}-${slug}-${l.volumeMl}`,
    brand: l.brand,
    name,
    flavour,
    code,
    volumeMl: l.volumeMl,
    caffeineMg,
    defaultPriceSek: l.priceSek,
    imageUrl: null,
    art: { base, accent, pattern: l.pattern },
    category: l.category,
    active: true,
    isCustom: false,
    caffeineChecked: caffeineMg !== null,
  }));
}

export const CATALOGUE: readonly Product[] = [
  ...line({ slug: 'monster', brand: 'Monster Energy', pattern: 'peaks', category: 'energy', volumeMl: 500, priceSek: 17.9 }, [
    ['original-green', 'Original Green', 'Classic', 'Og', '#17181C', '#7BD62B', 160],
    ['zero-sugar', 'Zero Sugar', 'Classic, sugar free', 'Zs', '#22242B', '#9CC7A0', 160],
    ['ultra-white', 'Ultra White', 'Citrus, sugar free', 'Uw', '#EDEFF4', '#8F98AB', 150],
    ['ultra-paradise', 'Ultra Paradise', 'Kiwi and lime, sugar free', 'Up', '#7FD6B4', '#1C7A5C', 150],
    ['ultra-violet', 'Ultra Violet', 'Grape, sugar free', 'Uv', '#8E6BE8', '#E3D7FF', 150],
    ['ultra-red', 'Ultra Red', 'Berry, sugar free', 'Ur', '#D93A4A', '#FFD0D5', 150],
    ['ultra-blue', 'Ultra Blue', 'Berry, sugar free', 'Ub', '#4B9FE8', '#DDF0FF', 150],
    ['ultra-rosa', 'Ultra Rosa', 'Pink citrus, sugar free', 'Ro', '#F2A6BF', '#A33B63', 150],
    ['ultra-gold', 'Ultra Gold', 'Pineapple, sugar free', 'Ug', '#E2B744', '#6E4E08', 150],
    ['ultra-fiesta', 'Ultra Fiesta', 'Mango, sugar free', 'Uf', '#38B7C7', '#FFC24A', 150],
    ['ultra-watermelon', 'Ultra Watermelon', 'Watermelon, sugar free', 'Wm', '#F0616B', '#2E9B62', 150],
    ['ultra-peachy-keen', 'Ultra Peachy Keen', 'Peach, sugar free', 'Pk', '#FFB38A', '#C44E2B', 150],
    ['mango-loco', 'Mango Loco', 'Mango', 'Lo', '#2FA7D8', '#FF9A2E', 160],
    ['pipeline-punch', 'Pipeline Punch', 'Passion fruit, orange and guava', 'Pp', '#F48FB1', '#3C7DD9', 160],
    ['pacific-punch', 'Pacific Punch', 'Red berries and cherry', 'Pa', '#B93545', '#F3DFC0', 160],
    ['aussie-lemonade', 'Aussie Lemonade', 'Lemonade', 'Al', '#F2D64B', '#2A6FB8', 160],
    ['khaotic', 'Khaotic', 'Orange and tropical', 'Kh', '#F07F2A', '#2B2140', 160],
    ['monarch', 'Monarch', 'Peach and nectarine', 'Mo', '#F6A15B', '#5A2A6E', 160],
  ]),
  ...line({ slug: 'red-bull', brand: 'Red Bull', pattern: 'halves', category: 'energy', volumeMl: 250, priceSek: 17.9 }, [
    ['original', 'Original', 'Classic', 'Rb', '#2E4A9E', '#C9D1DE', 80],
    ['sugarfree', 'Sugarfree', 'Classic, sugar free', 'Sf', '#8FC3EA', '#E9EEF5', 80],
    ['zero', 'Zero', 'Classic, sugar free', 'Ze', '#B9C6D6', '#E9EEF5', 80],
    ['blue-edition', 'Blue Edition', 'Blueberry', 'Be', '#3358C9', '#A9BCFF', 80],
    ['tropical-edition', 'Tropical Edition', 'Tropical fruit', 'Te', '#F5C63A', '#FFF0B8', 80],
    ['green-edition', 'Green Edition', 'Cactus', 'Ge', '#4FA866', '#C8F0C9', 80],
    ['peach-edition', 'Peach Edition', 'Peach', 'Pe', '#F59A84', '#FFE0D6', 80],
    ['white-edition', 'White Edition', 'Coconut and berry', 'We', '#E7E9F0', '#A7B0C4', 80],
    ['apricot-edition', 'Apricot Edition', 'Apricot and strawberry', 'Ae', '#F3A24A', '#FFE3BD', 80],
    ['watermelon-edition', 'Red Edition', 'Watermelon', 'Re', '#DD4150', '#FFC5CB', 80],
    ['pink-edition', 'Pink Edition', 'Raspberry, sugar free', 'Pi', '#EE6FA5', '#FFD4E6', 80],
  ]),
  ...line({ slug: 'nocco', brand: 'NOCCO', pattern: 'waves', category: 'performance', volumeMl: 330, priceSek: 21.9 }, [
    ['caribbean', 'Caribbean', 'Pineapple and coconut', 'Ca', '#F6D34C', '#2BB6A8', 180],
    ['blood-orange', 'Blood Orange del Sol', 'Blood orange', 'Bo', '#F0643C', '#FFC46B', 180],
    ['miami-strawberry', 'Miami Strawberry', 'Strawberry', 'Mi', '#F58CB4', '#5CC9D6', 180],
    ['limon-del-sol', 'Limón del Sol', 'Lemon', 'Li', '#F4E15A', '#7FB540', 180],
    ['mango-del-sol', 'Mango del Sol', 'Mango', 'Ma', '#FFAE3D', '#E2553A', 180],
    ['golden-grape', 'Golden Grape del Sol', 'Grape', 'Gg', '#C9CF63', '#7A5A9E', 180],
    ['sunny-soda', 'Sunny Soda', 'Orange soda', 'So', '#FF9440', '#FFE07A', 180],
    ['juicy-breeze', 'Juicy Breeze', 'Mixed fruit', 'Jb', '#F57D74', '#FFD9A0', 180],
    ['juicy-ruby', 'Juicy Ruby', 'Red fruit', 'Jr', '#C9345A', '#FFA9B8', 180],
    ['focus-cola', 'Focus Cola', 'Cola', 'Fc', '#5B2E2A', '#E9A15C', 180],
    ['focus-black-orange', 'Focus Black Orange', 'Orange', 'Fb', '#24232B', '#FF8A2B', 180],
    ['focus-raspberry-blast', 'Focus Raspberry Blast', 'Raspberry', 'Fr', '#2C2540', '#EE4F8B', 180],
  ]),
  ...line({ slug: 'celsius', brand: 'Celsius', pattern: 'rings', category: 'performance', volumeMl: 355, priceSek: 16.9 }, [
    ['citron-lime', 'Citron Lime', 'Lemon and lime', 'Ci', '#CFE66A', '#4C9A3B', 200],
    ['strawberry-lemonade', 'Strawberry Lemonade', 'Strawberry and lemon', 'Sl', '#F9A3AE', '#F2D94E', 200],
    ['sparkling-wild-berry', 'Sparkling Wild Berry', 'Berry', 'Wb', '#6A5ACD', '#F08CC0', 200],
    ['fresh-apple', 'Fresh Apple', 'Apple', 'Fa', '#8CCB5E', '#E8F7C9', 200],
    ['crispy-pear', 'Crispy Pear', 'Pear', 'Cp', '#C6D97A', '#6E8E35', 200],
    ['mango-passion', 'Mango Passion', 'Mango and passion fruit', 'Mp', '#FFB347', '#A8437F', 200],
    ['kiwi-guava', 'Kiwi Guava', 'Kiwi and guava', 'Kg', '#7CC57A', '#F28FA5', 200],
    ['blood-orange', 'Blood Orange', 'Blood orange', 'Bl', '#E9573F', '#FFD08A', 200],
    ['blueberry-frost', 'Blueberry Frost', 'Blueberry', 'Bf', '#4A6FC3', '#CFE2FF', 200],
  ]),
  ...line({ slug: 'reign', brand: 'Reign', pattern: 'burst', category: 'performance', volumeMl: 500, priceSek: 24.9 }, [
    ['melon-mania', 'Melon Mania', 'Watermelon', 'Mm', '#EF5B6E', '#8EDB77', 200],
    ['razzle-berry', 'Razzle Berry', 'Raspberry', 'Rz', '#3F7FE0', '#F16BA0', 200],
    ['sour-apple', 'Sour Apple', 'Apple', 'Sa', '#86C93F', '#1E3B1A', 200],
    ['lemon-hdz', 'Lemon HDZ', 'Lemon', 'Lh', '#F5DD45', '#2B2B33', 200],
    ['mang-o-matic', 'Mang-O-Matic', 'Mango', 'Mt', '#FFA02E', '#7A2F8C', 200],
    ['orange-dreamsicle', 'Orange Dreamsicle', 'Orange and vanilla', 'Od', '#FF9A5A', '#FFF0DC', 200],
    ['peach-fizz', 'Peach Fizz', 'Peach', 'Pf', '#FFB59A', '#D4526A', 200],
  ]),
  ...line({ slug: 'rockstar', brand: 'Rockstar', pattern: 'dots', category: 'energy', volumeMl: 500, priceSek: 17.9 }, [
    ['original', 'Original', 'Classic', 'Rs', '#1B1B20', '#F2C230', null],
    ['xdurance-blueberry', 'Xdurance Blueberry', 'Blueberry', 'Xb', '#2D5FB8', '#BFD9FF', null],
    ['punched-guava', 'Punched Guava', 'Guava', 'Gu', '#F07C8E', '#FFE08A', null],
  ]),
  ...line({ slug: 'battery', brand: 'Battery', pattern: 'steps', category: 'energy', volumeMl: 330, priceSek: 14.9 }, [
    ['original', 'Original', 'Classic', 'Ba', '#1F2126', '#E23B3B', 106],
    ['no-calories', 'No Calories', 'Classic, sugar free', 'Nc', '#D5D9E0', '#E23B3B', 106],
  ]),
  ...line({ slug: 'prime', brand: 'Prime Energy', pattern: 'slashes', category: 'performance', volumeMl: 330, priceSek: 24.9 }, [
    ['original', 'Original', 'Mixed fruit, sugar free', 'Pr', '#DDE3EE', '#2F62D9', 99],
    ['ice-pop', 'Ice Pop', 'Berry and citrus, sugar free', 'Ip', '#4A8CF0', '#F0525F', null],
    ['blue-raspberry', 'Blue Raspberry', 'Raspberry, sugar free', 'Br', '#2E9BE6', '#0F3F86', null],
  ]),
  ...line({ slug: 'clean-drink', brand: 'Clean Drink', pattern: 'dots', category: 'performance', volumeMl: 330, priceSek: 23.9 }, [
    ['watermelon', 'Vattenmelon', 'Watermelon', 'Va', '#F47C80', '#4FB56B', 180],
    ['pear', 'Päron', 'Pear', 'Pä', '#CBDD8A', '#7D9A3E', 180],
    ['fresh-soda', 'Fresh Soda', 'Citrus soda', 'Fs', '#9AD9E8', '#FFFFFF', 180],
    ['cola-zero', 'Cola Zero', 'Cola', 'Cz', '#4A2A26', '#D94A3D', 105],
  ]),
  ...line({ slug: 'powerking', brand: 'Powerking', pattern: 'slashes', category: 'energy', volumeMl: 250, priceSek: 8.5 }, [
    ['original', 'Original', 'Classic', 'Po', '#26324F', '#E8C24A', 80],
    ['sugarfree', 'Sugarfree', 'Classic, sugar free', 'Ps', '#AEBBD0', '#26324F', 80],
    ['raspberry', 'Raspberry', 'Raspberry', 'Pb', '#D9466F', '#FFD0DD', 80],
  ]),
];
