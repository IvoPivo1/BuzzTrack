/**
 * Starter catalogue: the Swedish market first, then the most popular brands nearby.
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
 * Lime and NOCCO Focus Black Orange (apotea.se), NOCCO Caribbean (ocado.com). Prime Ice Pop has
 * 140 mg in the United Kingdom. The values here are for the Swedish can.
 *
 * The later additions, also read 2026-12-25, cover flavours sold in Sweden since 2023:
 *   https://maviix.com/articles/nocco-smaker (and its pages on Monster, Red Bull, Celsius and
 *   Powerking), which copies the Swedish labels, nocco.com, monsterenergy.com, redbull.com/se-sv,
 *   cleandrink.se, apotea.se, and the Flakportalen table above for flavours no longer sold.
 * Sources disagree on Monster Absolutely Zero: 160 mg on the 2026 label, 150 in the 2023 table.
 * Ultra Vice Guava and Ruby Red have 160 mg in Sweden, unlike most of the Ultra line.
 * NOCCO has 105 mg in Norway, Denmark and Iceland. The values here are for the Swedish can.
 *
 * The most popular brands of the other Nordic countries, Germany, the United Kingdom and the
 * Balkans were added on 2026-12-29. Brands were picked from market reports, consumer surveys and
 * shops' best-seller lists, flavours from what is on sale now. Caffeine comes from the makers' own
 * pages and the labels that shops copy:
 *   energino.dk, state.nu, harboe.com (Denmark)
 *   hartwall.fi, kespro.com, k-ruoka.fi, s-kaupat.fi, olvi.fi (Finland)
 *   ringnes.no, ernær.no (Norway), rewe.de (Germany), tesco.com, sainsburys.co.uk (United Kingdom)
 *   and the brands' own sites and local shops for the rest.
 * Shops' labels disagree on Rockstar, 31 or 32 mg per 100 ml; the German label's 31 is used. Prime
 * Ice Pop and Blue Raspberry have 30 mg per 100 ml on the Swedish label (mathem.se, mat-online.se).
 * X-Ray Original is null because the old and new recipe differ, 16 or 32 mg per 100 ml.
 * "Booster" is the name of both a Danish and a German brand, so each has its maker in the name.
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
    ['absolutely-zero', 'Absolutely Zero', 'Classic, sugar free', 'Az', '#1B1D24', '#4BA3E3', 160],
    ['full-throttle-zero', 'Full Throttle Zero Sugar', 'Peach and nectarine, sugar free', 'Ft', '#F2EDE4', '#E8603C', 160],
    ['lando-norris-zero', 'Lando Norris Zero Sugar', 'Melon and yuzu, sugar free', 'Ln', '#D6F24A', '#2A5BD7', 160],
    ['vr46-zero', 'Valentino Rossi Zero Sugar', 'Citrus, sugar free', 'Vz', '#F4E03A', '#2450B8', 160],
    ['the-doctor-vr46', 'The Doctor VR46', 'Citrus', 'Vr', '#2450B8', '#F4E03A', 160],
    ['lewis-hamilton-44', 'Lewis Hamilton 44', 'Peach and nectarine', 'Lh', '#3A2A5E', '#F2C84B', 160],
    ['bad-apple', 'Bad Apple', 'Apple', 'Ap', '#A3232E', '#8CC63F', 160],
    ['rio-punch', 'Rio Punch', 'Papaya, vanilla and blackcurrant', 'Ri', '#F5B52E', '#1F9E6E', 160],
    ['viking-berry', 'Viking Berry', 'Nordic berries', 'Vb', '#34508F', '#C9476B', 160],
    ['mixxd-punch', 'Mixxd Punch', 'Tropical punch', 'Mx', '#7B2F8F', '#F2A33A', 160],
    ['ultra-strawberry-dreams', 'Ultra Strawberry Dreams', 'Strawberry, sugar free', 'Sd', '#F7B3C4', '#D9304F', 150],
    ['ultra-fantasy-ruby-red', 'Ultra Fantasy Ruby Red', 'Pink grapefruit, sugar free', 'Rr', '#E8506A', '#FFC9B8', 160],
    ['ultra-vice-guava', 'Ultra Vice Guava', 'Guava, sugar free', 'Vg', '#FF8FA3', '#2BC4C0', 160],
    ['ultra-blue-hawaiian', 'Ultra Blue Hawaiian', 'Tropical fruit, sugar free', 'Bh', '#2FB5D6', '#F7E08A', 160],
    ['ultra-sunrise', 'Ultra Sunrise', 'Citrus and orange, sugar free', 'Us', '#F6A02D', '#FFE3A6', 150],
    ['nitro-super-dry', 'Nitro Super Dry', 'Citrus', 'Ni', '#C7CCD6', '#1F7A4D', 160],
    ['nitro-cosmic-peach', 'Nitro Cosmic Peach', 'Peach', 'Cp', '#F2A07B', '#4B3A8C', 160],
    ['reserve-white-pineapple', 'Reserve White Pineapple', 'Pineapple', 'Wp', '#F3E9C4', '#D9A520', 160],
    ['reserve-watermelon', 'Reserve Watermelon', 'Watermelon', 'Rw', '#D94F5C', '#1E5B3A', 160],
    ['assault', 'Assault', 'Cola', 'As', '#5A5F55', '#C23030', 160],
    ['mule', 'Mule Ginger Brew', 'Ginger and lime', 'Mu', '#B87333', '#CFE27A', 160],
    ['rehab', 'Rehab', 'Tea and lemonade', 'Rh', '#E9C64A', '#6B4A1F', 160],
  ]),
  ...line({ slug: 'monster', brand: 'Monster Energy', pattern: 'peaks', category: 'energy', volumeMl: 250, priceSek: 24.9 }, [
    ['espresso-milk', 'Espresso Milk', 'Coffee and milk', 'Em', '#6B4630', '#EAD9C0', 150],
    ['espresso-vanilla', 'Espresso Vanilla', 'Coffee and vanilla', 'Ev', '#8A6240', '#F5E3B0', 150],
    ['espresso-salted-caramel', 'Espresso Salted Caramel', 'Coffee and salted caramel', 'Es', '#A8683A', '#F2C27E', 150],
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
    ['purple-edition', 'Purple Edition', 'Forest berries', 'Pu', '#7A4BB5', '#DCC8F5', 80],
    ['lilac-edition', 'Lilac Edition', 'Pink grapefruit and woodruff', 'La', '#BFA0E0', '#F3E8FF', 80],
    ['sea-blue-edition', 'Sea Blue Edition', 'Juneberry', 'Sb', '#2B8FB8', '#BFE9F5', 80],
    ['cherry-edition', 'Cherry Edition', 'Cherry and sakura', 'Ch', '#C92F55', '#FFD0DC', 80],
    ['peach-edition-sugarfree', 'Peach Edition Sugarfree', 'White peach, sugar free', 'Px', '#FBC4B0', '#F07F66', 80],
    ['yellow-edition-sugarfree', 'Yellow Edition Sugarfree', 'Sudachi and lime, sugar free', 'Ye', '#F2E14C', '#8DB83A', 80],
    ['winter-edition-pistachio', 'Winter Edition Pistachio', 'Pistachio and berries, sugar free', 'Wi', '#A9C68A', '#7A3B5E', 80],
    ['winter-edition-apple', 'Winter Edition Fuji Apple', 'Apple and ginger', 'Wa', '#D9483B', '#F6E3B4', 80],
  ]),
  ...line({ slug: 'nocco', brand: 'NOCCO', pattern: 'waves', category: 'performance', volumeMl: 330, priceSek: 21.9 }, [
    ['caribbean', 'Caribbean', 'Pineapple', 'Ca', '#F6D34C', '#2BB6A8', 180],
    ['blood-orange', 'Blood Orange del Sol', 'Blood orange', 'Bo', '#F0643C', '#FFC46B', 180],
    ['miami-strawberry', 'Miami Strawberry', 'Strawberry', 'Mi', '#F58CB4', '#5CC9D6', 180],
    ['limon-del-sol', 'Limón del Sol', 'Lemon', 'Li', '#F4E15A', '#7FB540', 180],
    ['mango-del-sol', 'Mango del Sol', 'Mango', 'Ma', '#FFAE3D', '#E2553A', 180],
    ['golden-grape', 'Golden Grape del Sol', 'Grapefruit', 'Gg', '#C9CF63', '#7A5A9E', 180],
    ['sunny-soda', 'Sunny Soda', 'Peach and raspberry', 'So', '#FF9440', '#FFE07A', 180],
    ['juicy-breeze', 'Juicy Breeze', 'Tropical nectar', 'Jb', '#F57D74', '#FFD9A0', 180],
    ['juicy-ruby', 'Juicy Ruby', 'Raspberry', 'Jr', '#C9345A', '#FFA9B8', 180],
    ['focus-cola', 'Focus Cola', 'Cola', 'Fc', '#5B2E2A', '#E9A15C', 180],
    ['focus-black-orange', 'Focus Black Orange', 'Orange', 'Fb', '#24232B', '#FF8A2B', 180],
    ['focus-raspberry-blast', 'Focus Raspberry Blast', 'Raspberry', 'Fr', '#2C2540', '#EE4F8B', 180],
    ['pear', 'Päron', 'Pear', 'Pä', '#C5D86D', '#5E8C31', 180],
    ['blue-raspberry', 'Blue Raspberry', 'Blue raspberry', 'Br', '#3D8FE0', '#E84F8A', 180],
    ['juicy-melba', 'Juicy Melba', 'Peach', 'Jm', '#FFB48F', '#E0566F', 180],
    ['berruba', 'Berruba', 'Strawberry and rhubarb', 'Be', '#E85C74', '#B8D67A', 180],
    ['san-citro', 'San Citro', 'Satsuma and lime', 'Sc', '#FFA63F', '#9CCB3B', 180],
    ['arancia', 'Arancia', 'Orange and pomegranate', 'Ar', '#F2742C', '#B3203F', 180],
    ['pomelo', 'Pomelo', 'Pomelo and lemon', 'Pm', '#F7C9A0', '#E8D24A', 180],
    ['carnival', 'Carnival', 'Exotic fruit', 'Cr', '#E0418F', '#FFC93C', 180],
    ['tropical', 'Tropical', 'Tropical fruit', 'Tr', '#F27FA8', '#FFD166', 180],
    ['golden-soleil', 'Golden Soleil', 'Exotic raspberry', 'Gs', '#F4B63E', '#D93D6A', 180],
    ['goldiberry', 'Goldiberry', 'Golden berry', 'Gb', '#EFA020', '#6E8F2B', 180],
    ['cherry-berry', 'Cherry Berry', 'Cherry and strawberry', 'Cb', '#B5203F', '#FF9DB0', 180],
    ['peach', 'Persika', 'Peach', 'Pe', '#F9BC92', '#F07A4A', 180],
    ['passion', 'Passion', 'Passion fruit', 'Pf', '#8A4FA3', '#F7C843', 180],
    ['blueberry', 'Blueberry', 'Blueberry', 'Bb', '#41549E', '#B9C6F2', 180],
    ['cassis-summer', 'Cassis Summer', 'Blackcurrant', 'Cs', '#5C2A63', '#E58CC0', 180],
    ['golden-era', 'Golden Era', 'Golden kiwi and strawberry', 'Ge', '#D9B23A', '#E0566F', 180],
    ['ice-soda', 'Ice Soda', 'Lemonade', 'Is', '#CFEAF5', '#5FA8D3', 180],
    ['cloudy-soda', 'Cloudy Soda', 'Orange and passion fruit', 'Cl', '#F7D9A8', '#F08A3C', 180],
    ['julmust', 'Julmust', 'Christmas must, a spiced malt soda', 'Ju', '#5A1F1F', '#D9B25A', 180],
    ['paskmust', 'Påskmust', 'Easter must, a spiced malt soda', 'Pk', '#4A2B1C', '#F2D64B', 180],
    ['skum-tomte', 'Skum Tomte', 'Strawberry candy', 'St', '#E3475A', '#FFF1F1', 180],
    ['skum-nisse', 'Skum Nisse', 'Wild strawberry candy', 'Sn', '#C73A4E', '#F6D9B8', 180],
    ['skum-hare', 'Skum Hare', 'Foam candy', 'Sh', '#FBE3A6', '#F2A0B5', 180],
    ['focus-guavo', 'Focus Guavo', 'Guava', 'Fg', '#F47C8C', '#2F3B36', 180],
    ['focus-passionite', 'Focus Passionite', 'Passion fruit', 'Fp', '#3B2350', '#F4B93A', 180],
    ['focus-the-berries', 'Focus The Berries', 'Red berries', 'Ft', '#2B1B2A', '#E23A52', 180],
    ['focus-stellar-blend', 'Focus Stellar Blend', 'Pineapple and mangosteen', 'Fs', '#2A2350', '#F6D34C', 180],
    ['focus-ramonade', 'Focus Ramonade', 'Rambutan, melon and apple', 'Fa', '#1F3A33', '#F08A9B', 180],
    ['focus-grand-sour', 'Focus Grand Sour', 'Lemon, elderflower and apple', 'Fo', '#2E3134', '#E6E04A', 180],
    ['focus-melon-crush', 'Focus Melon Crush', 'Melon', 'Fm', '#1F2F2A', '#7FD67A', 180],
    ['focus-legend-soda', 'Focus Legend Soda', 'Apple and orange soda', 'Fl', '#2C2A22', '#E0A83A', 180],
    ['focus-pearade', 'Focus Pearade', 'Pear', 'Fe', '#26301F', '#C5D86D', 180],
    ['caribbean-caffeine-free', 'Caribbean BCAA+ (caffeine free)', 'Pineapple', 'C0', '#7CCBA0', '#F6D34C', 0],
    ['apple-caffeine-free', 'Äpple BCAA+ (caffeine free)', 'Apple', 'Ä0', '#A9D46A', '#E9F7D0', 0],
    ['peachango-caffeine-free', 'Peachango BCAA+ (caffeine free)', 'Peach and mango', 'P0', '#FFC27A', '#8FD0B5', 0],
  ]),
  ...line({ slug: 'nocco', brand: 'NOCCO', pattern: 'waves', category: 'performance', volumeMl: 355, priceSek: 21.9 }, [
    ['electrolyte-lemon-lime', 'Electrolyte Lemon/Lime', 'Lemon and lime', 'El', '#E9F08A', '#58B368', 180],
    ['electrolyte-blood-orange', 'Electrolyte Blood Orange', 'Blood orange', 'Eb', '#F58A6B', '#C9304A', 180],
    ['electrolyte-pink-grape', 'Electrolyte Pink Grape', 'Pink grapefruit', 'Ep', '#F9B7BE', '#E8607A', 180],
  ]),
  ...line({ slug: 'nocco', brand: 'NOCCO', pattern: 'waves', category: 'performance', volumeMl: 250, priceSek: 24.9 }, [
    ['pwo-blue-raspberry', 'PWO Blue Raspberry', 'Blue raspberry', 'Wb', '#1F4FA0', '#7FD0F5', 200],
    ['pwo-cherry', 'PWO Cherry', 'Cherry', 'Wc', '#8E1B34', '#FF8FA0', 200],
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
    ['peach-vibe', 'Peach Vibe', 'White peach', 'Pv', '#FFC2A6', '#EC6F7E', 200],
    ['orange-rush', 'Orange Rush', 'Orange', 'Or', '#FF9330', '#FFE1A8', 200],
    ['summer-vibe', 'Summer Vibe', 'Raspberry and peach', 'Sv', '#F7798C', '#FFC98F', 200],
    ['dragon-fruit', 'Dragon Fruit', 'Dragon fruit', 'Df', '#E0409A', '#B6E36A', 200],
    ['astro-vibe', 'Astro Vibe', 'Blue raspberry', 'Av', '#3B6FD9', '#B59CFF', 200],
    ['jungle-vibe', 'Jungle Vibe', 'Pineapple, mango, passion fruit and guava', 'Jv', '#2F9E6B', '#FFC93C', 200],
    ['galaxy-vibe', 'Galaxy Vibe', 'Strawberry and watermelon', 'Gv', '#5B3FA8', '#FF7F9E', 200],
    ['retro-vibe', 'Retro Vibe', 'Raspberry, orange and lime', 'Rv', '#F2603D', '#54C6C0', 200],
    ['volt-vibe', 'Volt Vibe', 'Lemon, peach and lychee', 'Vv', '#F2EB3D', '#7A4FD0', 200],
    ['sunshine-vibe', 'Sunshine Vibe', 'Strawberry, pineapple and lime', 'Su', '#FFCB3D', '#F0607F', 200],
    ['winter-vibe', 'Winter Vibe', 'Cranberry', 'Wv', '#B8DDF0', '#C42F4E', 200],
    ['spritz-vibe', 'Spritz Vibe', 'Spritz', 'Sz', '#FF7A45', '#FFD9B0', 200],
    ['mango-lemonade', 'Mango Lemonade', 'Mango and lemon', 'Ml', '#FFBE3A', '#F5EE7A', 200],
    ['strawberry-passionfruit', 'Strawberry Passionfruit', 'Strawberry and passion fruit', 'Sp', '#EF5570', '#F9C846', 200],
    ['pear-limeade', 'Pear Limeade', 'Pear and lime', 'Pl', '#BFDC6A', '#3FA45B', 200],
    ['mixed-berries', 'Mixed Berries', 'Raspberry, blueberry and blackberry', 'Mb', '#59397F', '#E8608F', 200],
    ['cherry-lime', 'Cherry Lime', 'Cherry and lime', 'Cl', '#C22C48', '#A6D84E', 200],
  ]),
  ...line({ slug: 'celsius', brand: 'Celsius', pattern: 'rings', category: 'performance', volumeMl: 250, priceSek: 16.9 }, [
    ['raspberry-peach', 'Raspberry Peach', 'Raspberry and peach', 'Rp', '#F58A8F', '#FFD0A0', 140],
    ['green-apple-cherry', 'Green Apple Cherry', 'Apple and cherry', 'Ga', '#9CCB4A', '#C92F48', 140],
    ['raspberry-acai', 'Hallon Açaí', 'Raspberry and açaí berry', 'Ha', '#A83A7A', '#F5A3C5', 140],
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
    ['original', 'Original', 'Classic', 'Rs', '#1B1B20', '#F2C230', 155],
    ['xdurance-blueberry', 'Xdurance Blueberry', 'Blueberry', 'Xb', '#2D5FB8', '#BFD9FF', 155],
    ['punched-guava', 'Punched Guava', 'Guava', 'Gu', '#F07C8E', '#FFE08A', 155],
    ['juiced-el-mango', 'Juiced El Mango', 'Mango and apple', 'Em', '#F59A2B', '#2F8F5B', 155],
  ]),
  ...line({ slug: 'battery', brand: 'Battery', pattern: 'steps', category: 'energy', volumeMl: 330, priceSek: 14.9 }, [
    ['original', 'Original', 'Classic', 'Ba', '#1F2126', '#E23B3B', 106],
    ['no-calories', 'No Calories', 'Classic, sugar free', 'Nc', '#D5D9E0', '#E23B3B', 106],
    ['jungled', 'Jungled', 'Tropical fruit', 'Ju', '#2F8F5B', '#F6C544', 106],
    ['juiced-bright', 'Juiced Bright', 'Sour apple', 'Jb', '#9BD13C', '#1F2126', 106],
  ]),
  ...line({ slug: 'battery', brand: 'Battery', pattern: 'steps', category: 'energy', volumeMl: 500, priceSek: 24.9 }, [
    ['fresh', 'Fresh', 'Exotic fruit', 'Fr', '#F2B43A', '#1F2126', 160],
    ['remix', 'Remix', 'Strawberry and lime', 'Rx', '#E8486A', '#A9D94B', 160],
    ['whirl', 'Whirl', 'Blue raspberry', 'Wh', '#2E9BE6', '#E23B3B', 160],
    ['peachberry', 'Peachberry', 'Peach and raspberry', 'Pb', '#F7A27C', '#C9305C', 160],
    ['blueberry', 'Blueberry', 'Blueberry', 'Bl', '#3B4FA3', '#B9C8FF', 160],
    ['juiced-citrus', 'Juiced Citrus', 'Pink grapefruit and orange', 'Jc', '#F58A5B', '#FFE08A', 160],
    ['charged-exotic-fruits', 'Charged Exotic Fruits', 'Exotic fruit, sugar free', 'Ce', '#EDEFF4', '#F08A2B', 160],
  ]),
  ...line({ slug: 'prime', brand: 'Prime Energy', pattern: 'slashes', category: 'performance', volumeMl: 330, priceSek: 24.9 }, [
    ['original', 'Original', 'Mixed fruit, sugar free', 'Pr', '#DDE3EE', '#2F62D9', 99],
    ['ice-pop', 'Ice Pop', 'Berry and citrus, sugar free', 'Ip', '#4A8CF0', '#F0525F', 99],
    ['blue-raspberry', 'Blue Raspberry', 'Raspberry, sugar free', 'Br', '#2E9BE6', '#0F3F86', 99],
  ]),
  ...line({ slug: 'clean-drink', brand: 'Clean Drink', pattern: 'dots', category: 'performance', volumeMl: 330, priceSek: 23.9 }, [
    ['watermelon', 'Vattenmelon', 'Watermelon', 'Va', '#F47C80', '#4FB56B', 180],
    ['pear', 'Päron', 'Pear', 'Pä', '#CBDD8A', '#7D9A3E', 180],
    ['fresh-soda', 'Fresh Soda', 'Citrus soda', 'Fs', '#9AD9E8', '#FFFFFF', 180],
    ['cola-zero', 'Cola Zero', 'Cola', 'Cz', '#4A2A26', '#D94A3D', 105],
    ['pear-apple', 'Päron/Äpple', 'Pear and apple', 'Pp', '#B9D46F', '#E9F3C8', 180],
    ['passion', 'Passion', 'Passion fruit', 'Pa', '#F2B63A', '#7A3F8F', 180],
    ['melon-apple', 'Melon/Äpple', 'Melon and apple', 'Ma', '#F58F7C', '#A7D46A', 180],
    ['strawberry-sunset', 'Strawberry Sunset', 'Strawberry', 'Ss', '#F2607A', '#FFB765', 180],
    ['raspberry-lemonade', 'Raspberry Lemonade', 'Raspberry and lemon', 'Rl', '#E84C7D', '#F7E463', 180],
    ['wild-berries', 'Vilda Bär', 'Blue raspberry and salmonberry', 'Vi', '#4F6FC4', '#F59A7A', 180],
    ['savd-pear', 'Sav:D Päron', 'Pear and apple', 'Sp', '#D8E29A', '#6E9440', 105],
    ['savd-raspberry', 'Sav:D Hallon', 'Raspberry and apple', 'Sh', '#F08CA6', '#B92E56', 105],
    ['savd-lemonade', 'Sav:D Farmors Lemonad', 'Lemonade and apple', 'Sl', '#F6EA8C', '#8DB84E', 105],
    ['savd-strawberry-peach', 'Sav:D Jordgubb/Persika', 'Strawberry and peach', 'Sj', '#F9A892', '#E2465F', 105],
    ['savd-apple-yuzu', 'Sav:D Äpple/Yuzu', 'Apple and yuzu', 'Sy', '#CFE06A', '#F2C230', 105],
    ['savd-fruit-soda', 'Sav:D Fruktsoda', 'Fruit soda', 'Sf', '#F7B25A', '#E2574C', 105],
    ['savd-peach', 'Sav:D Persika', 'Peach and apple', 'Se', '#FBC09A', '#D9704A', 105],
  ]),
  ...line({ slug: 'powerking', brand: 'Powerking', pattern: 'slashes', category: 'energy', volumeMl: 250, priceSek: 8.5 }, [
    ['original', 'Original', 'Classic', 'Po', '#26324F', '#E8C24A', 80],
    ['sugarfree', 'Sugarfree', 'Classic, sugar free', 'Ps', '#AEBBD0', '#26324F', 80],
    ['raspberry', 'Raspberry', 'Raspberry', 'Pb', '#D9466F', '#FFD0DD', 80],
    ['strawberry', 'Strawberry', 'Strawberry', 'Pj', '#E8475E', '#FFD3D8', 80],
    ['watermelon', 'Watermelon', 'Watermelon', 'Pw', '#F0626E', '#3F9E5A', 80],
    ['mango', 'Mango', 'Mango', 'Pm', '#FFAA33', '#FFE2A8', 80],
    ['passion', 'Passion', 'Passion fruit', 'Pf', '#7D4A9C', '#F6C544', 80],
    ['pear-sugarfree', 'Päron Sugarfree', 'Pear, sugar free', 'Pä', '#C3D77A', '#5F8A35', 80],
    ['lemon-lime-sugarfree', 'Lemon/Lime Sugarfree', 'Lemon and lime, sugar free', 'Pl', '#DDEB6A', '#4BA35A', 80],
  ]),
  ...line({ slug: 'powerking', brand: 'Powerking', pattern: 'slashes', category: 'performance', volumeMl: 330, priceSek: 12.9 }, [
    ['protein-peach', 'Peach Nektar Protein', 'Peach and nectarine, sugar free', 'Pn', '#F9B48C', '#26324F', 178],
    ['electrolytes-pink-lemonade', 'Pink Lemonade Elektrolytes', 'Pink lemonade, sugar free', 'Pd', '#F79AB4', '#26324F', 178],
    ['electrolytes-yuzu-lime', 'Yuzu Lime Elektrolytes', 'Yuzu and lime, sugar free', 'Py', '#D6E457', '#26324F', 178],
  ]),
  ...line({ slug: 'faxe-kondi-booster', brand: 'Faxe Kondi Booster', pattern: 'waves', category: 'energy', volumeMl: 500, priceSek: 17.9 }, [
    ['original', 'Original', 'Lemon and lime', 'Bo', '#1E7A46', '#F4E03A', 160],
    ['free', 'Free', 'Lemon and lime, sugar free', 'Fr', '#E6EDF0', '#1E7A46', 160],
    ['black-edition', 'Black Edition', 'Classic', 'Be', '#1A1B20', '#3FBF6B', 160],
    ['black-edition-zero', 'Black Edition Zero', 'Classic, sugar free', 'Bz', '#3A3D46', '#D5D9E0', 160],
    ['blue-boost-zero', 'Blue Boost Zero', 'Citrus, sugar free', 'Bb', '#2F7FE0', '#BFE3FF', 160],
    ['pineapple-boost', 'Pineapple Boost', 'Pineapple', 'Pi', '#F2C93A', '#2E8B57', 160],
    ['exotic-boost', 'Exotic Boost', 'Exotic fruit and pineapple', 'Ex', '#F28A2E', '#7B2F8F', 160],
    ['red-berry-boost', 'Red Berry Boost', 'Red berries', 'Rb', '#C92C46', '#FFC2CC', 160],
    ['lemon', 'Lemon', 'Lemon', 'Le', '#F6E24A', '#1E7A46', 160],
    ['energy', 'Energy', 'Classic and blueberry', 'En', '#27408B', '#8FD0F5', 160],
    ['orange-boost', 'Orange Boost', 'Orange', 'Or', '#F5822A', '#FFE0B8', 160],
    ['bubbly-boost', 'Bubbly Boost', 'Sparkling wine', 'Bu', '#D9B65C', '#3B2A12', 160],
    ['sour-cherry-boost-zero', 'Sour Cherry Boost Zero', 'Cherry, sugar free', 'Sc', '#8E1F3A', '#F58CA0', 160],
    ['icy-boost-zero', 'Icy Boost Zero', 'Vanilla, sugar free', 'Ic', '#DDF0FA', '#4B9FE8', 160],
    ['bubble-boost', 'Bubble Boost', 'Bubble gum', 'Bg', '#F58CBF', '#3FA9E0', 160],
    ['purple-boost', 'Purple Boost', 'Mangosteen', 'Pu', '#6E3FA3', '#E3C8FF', 160],
  ]),
  ...line({ slug: 'cult', brand: 'Cult Energy', pattern: 'slashes', category: 'energy', volumeMl: 500, priceSek: 19.9 }, [
    ['original', 'Original', 'Classic', 'Cu', '#17181C', '#E03A3A', 160],
    ['sugar-free', 'Sugar Free', 'Classic, sugar free', 'Cs', '#E3E6EC', '#E03A3A', 160],
  ]),
  ...line({ slug: 'state', brand: 'State Energy', pattern: 'halves', category: 'energy', volumeMl: 400, priceSek: 24.9 }, [
    ['lime-orange', 'Lime/Orange', 'Lime and orange', 'Lo', '#B8DB3C', '#F28A2E', 128],
    ['lime-orange-zero', 'Lime/Orange Zero', 'Lime and orange, sugar free', 'Lz', '#EDF3DA', '#F28A2E', 128],
    ['pineapple', 'Pineapple', 'Pineapple', 'Pa', '#F6D34A', '#3F8F4F', 128],
    ['pineapple-zero', 'Pineapple Zero', 'Pineapple, sugar free', 'Pz', '#FBF1C8', '#3F8F4F', 128],
    ['passionfruit', 'Passionfruit', 'Passion fruit', 'Pf', '#7D3F98', '#F6C544', 128],
    ['orange', 'Orange', 'Orange', 'Or', '#F47F2A', '#FFE3BF', 128],
  ]),
  ...line({ slug: 'x-ray', brand: 'X-Ray', pattern: 'burst', category: 'energy', volumeMl: 500, priceSek: 14.9 }, [
    ['original', 'Original', 'Classic', 'Xr', '#1C1F26', '#5FD0E8', null],
    ['lemon-lime-zero', 'Lemon & Lime Zero', 'Lemon and lime, sugar free', 'Xl', '#D3E84F', '#2F7F4F', 160],
    ['pink-lemonade', 'Pink Lemonade', 'Pink lemonade', 'Xp', '#F590B2', '#FFE98A', 160],
  ]),
  ...line({ slug: 'megaforce', brand: 'Megaforce', pattern: 'peaks', category: 'energy', volumeMl: 500, priceSek: 12.9 }, [
    ['original', 'Original', 'Classic', 'Mf', '#1B1C22', '#F0C230', 160],
    ['sugarfree', 'Sugarfree', 'Classic, sugar free', 'Ms', '#DDE2EA', '#3A6FD0', 160],
    ['solar-citrus', 'Solar Citrus', 'Citrus, sugar free', 'So', '#F6C52E', '#E8603C', 160],
    ['banana', 'Banana', 'Banana, sugar free', 'Mb', '#F9E065', '#5A3B1E', 160],
  ]),
  ...line({ slug: 'ed', brand: 'ED', pattern: 'steps', category: 'energy', volumeMl: 500, priceSek: 19.9 }, [
    ['original', 'Original', 'Classic', 'Ed', '#C8202F', '#FFFFFF', 160],
    ['original-no-sugar', 'Original No Sugar', 'Classic, sugar free', 'En', '#EEF0F4', '#C8202F', 160],
    ['lemon-no-sugar', 'Lemon No Sugar', 'Lemon, sugar free', 'El', '#F5E24D', '#2B2D33', 160],
    ['raspberry-no-sugar', 'Raspberry No Sugar', 'Raspberry, sugar free', 'Er', '#E0436F', '#FFD3DF', 160],
    ['dragonfruit-frost-edition', 'Dragonfruit Frost Edition', 'Dragon fruit and cranberry', 'Df', '#D8489A', '#C9F0F7', 160],
    ['passion-boost-no-sugar', 'Passion Boost No Sugar', 'Passion fruit, sugar free', 'Pb', '#D9A93A', '#6E2F7F', 160],
    ['hydrated-blue-raspberry', 'HydratED Blue Raspberry', 'Blue raspberry', 'Hb', '#3AA5E8', '#EAF7FF', 160],
    ['extra-caffeine-no-sugar', 'Extra Caffeine No Sugar', 'Classic, sugar free', 'Ec', '#23252C', '#F03A3A', 200],
  ]),
  ...line({ slug: 'euro-shopper', brand: 'Euro Shopper (ES)', pattern: 'halves', category: 'energy', volumeMl: 500, priceSek: 10.9 }, [
    ['original', 'Original', 'Classic', 'Es', '#D92B2B', '#2A4FA8', 150],
    ['sugar-free', 'Sugar Free', 'Classic, sugar free', 'Sf', '#3F7FD6', '#F2F4F8', null],
  ]),
  ...line({ slug: 'teho', brand: 'Teho', pattern: 'burst', category: 'energy', volumeMl: 500, priceSek: 18.9 }, [
    ['original', 'Original', 'Classic', 'Te', '#E8A21E', '#1B1C22', 160],
    ['kirpee-mansikka', 'Kirpee Mansikka', 'Sour strawberry', 'Km', '#E8405A', '#FFE08A', 160],
    ['viilee-paaryna', 'Viilee Päärynä', 'Pear', 'Vp', '#B9D65A', '#2F6F4F', 160],
  ]),
  ...line({ slug: 'teho', brand: 'Teho', pattern: 'burst', category: 'energy', volumeMl: 330, priceSek: 16.9 }, [
    ['lime-sugar-free', 'Lime Sokeriton', 'Lime, sugar free', 'Tl', '#A6DB3F', '#1B1C22', 106],
    ['lime-passion', 'Lime-Passion', 'Lime and passion fruit', 'Lp', '#6FBF4B', '#7D3F98', 106],
    ['hullu-kallo', 'Hullu Kallo', 'Raspberry and liquorice', 'Hk', '#2A1F2E', '#F04F86', 106],
    ['tactical-raspberry-citrus', 'Tactical Vadelma-Sitrus', 'Raspberry and citrus, sugar free', 'Tr', '#5A6348', '#F0607F', 180],
    ['tactical-lemon', 'Tactical Sitruuna', 'Lemon, sugar free', 'Ts', '#6B7350', '#F5E04A', 180],
  ]),
  ...line({ slug: 'burn', brand: 'Burn', pattern: 'peaks', category: 'energy', volumeMl: 500, priceSek: 24.9 }, [
    ['original', 'Original', 'Classic', 'Bn', '#17181C', '#F04A23', 160],
    ['mango', 'Mango', 'Mango', 'Ma', '#F79A1E', '#3A1A10', 160],
    ['zero-raspberry', 'Zero Raspberry', 'Raspberry, sugar free', 'Zr', '#D62F66', '#FFD0DF', 160],
    ['zero-peach', 'Zero Peach', 'Peach, sugar free', 'Zp', '#F9A77F', '#8F2F1F', 160],
  ]),
  ...line({ slug: 'burn', brand: 'Burn', pattern: 'peaks', category: 'energy', volumeMl: 250, priceSek: 14.9 }, [
    ['apple-kiwi', 'Apple Kiwi', 'Apple and kiwi', 'Ak', '#8CC63F', '#2F4F1F', 80],
    ['sour-twist', 'Sour Twist', 'Green apple', 'St', '#C6E03A', '#17181C', 80],
    ['fruit-punch', 'Fruit Punch', 'Tropical punch', 'Fp', '#E0364A', '#FFC23A', 80],
    ['orange-fire', 'Orange Fire', 'Orange', 'Of', '#F5701E', '#FFE08A', 80],
    ['zero-sugar', 'Zero Sugar', 'Classic, sugar free', 'Zs', '#C9CED8', '#F04A23', 80],
  ]),
  ...line({ slug: 'effect', brand: 'effect', pattern: 'rings', category: 'energy', volumeMl: 330, priceSek: 15.9 }, [
    ['classic', 'Classic', 'Classic', 'Ef', '#1A1C22', '#D9DEE6', 106],
    ['zero', 'Zero', 'Classic, sugar free', 'Ze', '#E9ECF1', '#1A1C22', 106],
    ['black-acai', 'Black Açaí', 'Açaí berry', 'Ba', '#2A1838', '#B066D9', 73],
    ['black-acai-zero', 'Black Açaí Zero', 'Açaí berry, sugar free', 'Bz', '#B9A3CC', '#2A1838', 73],
    ['bubble-gum', 'Bubble Gum', 'Bubble gum', 'Bu', '#F78FC0', '#4BB5E8', 106],
    ['coconut-blueberry', 'Coconut Blueberry', 'Coconut and blueberry', 'Cb', '#4F66C4', '#F5F0E6', 106],
    ['habibi-berry', 'Habibi Berry', 'Raspberry, grape and blackcurrant', 'Hb', '#8F2A6E', '#E8C24A', 106],
    ['strawberry-apricot', 'Strawberry Apricot', 'Strawberry and apricot', 'Sa', '#F2606A', '#FFC27A', 106],
    ['grape-mint', 'Grape Mint', 'Grape and mint', 'Gm', '#6F4BB0', '#9BE3C6', 106],
  ]),
  ...line({ slug: '28-black', brand: '28 Black', pattern: 'dots', category: 'energy', volumeMl: 250, priceSek: 15.9 }, [
    ['acai', 'Açaí', 'Açaí berry', 'Ac', '#1B1420', '#A64FC9', 80],
    ['sour-mango-kiwi', 'Sour Mango-Kiwi', 'Mango and kiwi', 'Mk', '#F2A52E', '#6FB53A', 80],
  ]),
  ...line({ slug: 'gonrgy', brand: 'Gönrgy', pattern: 'slashes', category: 'energy', volumeMl: 500, priceSek: 19.9 }, [
    ['mango-slam', 'Mango Slam', 'Mango', 'Ms', '#FF9F2E', '#D9364A', 160],
    ['paradise-punch', 'Paradise Punch', 'Tropical punch', 'Pp', '#F0508A', '#FFD04A', 160],
    ['kaktus-kick', 'Kaktus Kick', 'Cactus', 'Kk', '#5FBF6B', '#F07FB0', 160],
    ['apfelringe', 'Apfelringe', 'Apple ring candy', 'Ar', '#B4DB48', '#E8483F', 160],
    ['cola-cherry', 'Cola Cherry', 'Cola and cherry', 'Cc', '#4A1F1A', '#E8364F', 160],
    ['lucky-cherry', 'Lucky Cherry', 'Cherry and pomegranate', 'Lc', '#C21F3F', '#FFC4CF', 160],
    ['miami-splash', 'Miami Splash', 'Tropical fruit', 'Mi', '#2FC4C9', '#F56FB0', 160],
    ['viva-fundarina', 'Viva Fundarina', 'Mandarin orange', 'Vf', '#F77F1E', '#FFF0C9', 160],
    ['white-peach-zero', 'White Peach Zero', 'White peach, sugar free', 'Wp', '#FBDCCB', '#F0806A', 160],
    ['juneberry-jam-zero', 'Juneberry Jam Zero', 'Juneberry, sugar free', 'Jj', '#7A3A8F', '#F2C3E0', 160],
    ['blueberry-coconut-zero', 'Blueberry Coconut Zero', 'Blueberry and coconut, sugar free', 'Bc', '#3F5FC0', '#F4F1EA', 160],
    ['sweet-lemon-zero', 'Sweet Lemon Zero', 'Lemon, sugar free', 'Sl', '#F8E858', '#3F9E5A', 160],
  ]),
  ...line({ slug: 'booster-edeka', brand: 'Booster (EDEKA)', pattern: 'burst', category: 'energy', volumeMl: 330, priceSek: 8.9 }, [
    ['original', 'Original', 'Classic', 'Bo', '#1F3F94', '#F4F6FA', 106],
    ['absolute-zero', 'Absolute Zero', 'Classic, sugar free', 'Az', '#EDF0F5', '#1F3F94', 106],
    ['juicy', 'Juicy', 'Cranberry', 'Jy', '#C8283F', '#FFD9A0', 106],
    ['exotic', 'Exotic', 'Exotic fruit', 'Ex', '#F7A32E', '#2FA060', 106],
    ['strawberry-apricot', 'Strawberry Apricot', 'Strawberry and apricot', 'Sa', '#F0606F', '#FFC98A', 106],
    ['blueberry-coconut', 'Blueberry Coconut', 'Blueberry and coconut', 'Bc', '#4358B5', '#F2EEE3', 106],
    ['juneberry', 'Juneberry', 'Juneberry', 'Jb', '#7F3F98', '#D9B8EA', 106],
    ['kaktusfrucht', 'Kaktusfrucht', 'Cactus', 'Kf', '#4FB56B', '#F27FA8', 106],
  ]),
  ...line({ slug: 'relentless', brand: 'Relentless', pattern: 'peaks', category: 'energy', volumeMl: 500, priceSek: 15.9 }, [
    ['origin', 'Origin', 'Classic', 'Re', '#16171B', '#C9A24A', 160],
    ['cherry', 'Cherry', 'Cherry', 'Ch', '#9E1B32', '#F2A3B0', 160],
    ['fruit-punch', 'Fruit Punch', 'Tropical punch', 'Fp', '#E04A2F', '#FFC84A', 160],
    ['guava', 'Guava', 'Guava', 'Gv', '#F07F92', '#2F8F6B', 160],
    ['white-citrus', 'White Citrus', 'Citrus', 'Wc', '#F1F3F6', '#D6C93A', 160],
  ]),
  ...line({ slug: 'boost', brand: 'Boost', pattern: 'rings', category: 'energy', volumeMl: 250, priceSek: 8.9 }, [
    ['original', 'Original', 'Classic', 'Bt', '#1F5FC4', '#F03A3A', 75],
    ['sugar-free', 'Sugar Free', 'Classic, sugar free', 'Bs', '#DCE6F5', '#1F5FC4', 75],
    ['red-berry', 'Red Berry', 'Red berries', 'Rb', '#CF2F45', '#FFCCD4', 75],
    ['mango', 'Mango', 'Mango', 'Bm', '#FBA52E', '#C9402F', 75],
    ['cherry', 'Cherry', 'Cherry', 'Bc', '#8F1A35', '#F59AAE', 75],
  ]),
  ...line({ slug: 'lucozade-alert', brand: 'Lucozade Alert', pattern: 'halves', category: 'energy', volumeMl: 500, priceSek: 16.9 }, [
    ['original', 'Original', 'Classic', 'La', '#E8471E', '#FFD23A', 160],
    ['cherry-blast', 'Cherry Blast', 'Cherry', 'Cb', '#B01F3C', '#FFD23A', 160],
    ['tropical-burst', 'Tropical Burst', 'Tropical fruit', 'Tb', '#F7A62E', '#2FA36B', 160],
    ['blue-rush', 'Blue Rush', 'Blue raspberry', 'Br', '#2A86E0', '#FFD23A', 160],
  ]),
  ...line({ slug: 'hell', brand: 'Hell', pattern: 'burst', category: 'energy', volumeMl: 250, priceSek: 8.9 }, [
    ['classic', 'Classic', 'Classic', 'He', '#1A1012', '#D9202B', 80],
    ['zero-classic', 'Zero Classic', 'Classic, sugar free', 'Hz', '#DDE0E6', '#D9202B', 80],
    ['black-cherry', 'Black Cherry', 'Black cherry', 'Hc', '#4F1026', '#F06A8A', 80],
    ['cactus-twist', 'Cactus Twist', 'Strawberry and lemon', 'Ct', '#6FC25A', '#F0607A', 80],
    ['cotton-candy', 'Cotton Candy', 'Cotton candy', 'Cc', '#F7A3CF', '#6FC8F0', 80],
    ['strong-apple', 'Strong Apple', 'Apple', 'Sa', '#7FBF2F', '#1A1012', 96],
    ['strong-red-grape', 'Strong Red Grape', 'Red grape', 'Sg', '#7A1F4F', '#D9A3C6', 96],
    ['strong-watermelon', 'Strong Watermelon', 'Watermelon', 'Sw', '#F05A66', '#2F8F4F', 96],
  ]),
  ...line({ slug: 'guarana', brand: 'Guarana', pattern: 'waves', category: 'energy', volumeMl: 250, priceSek: 8.9 }, [
    ['original', 'Original', 'Classic', 'Gu', '#1F6F3A', '#F2D03A', 80],
    ['aphrodisiac', 'Aphrodisiac', 'Passion fruit', 'Ga', '#A3203F', '#F7C0CC', 80],
    ['cactus', 'Cactus', 'Cactus', 'Gc', '#56B86A', '#EAF5D0', 80],
  ]),
  ...line({ slug: 'kong-strong', brand: 'Kong Strong', pattern: 'steps', category: 'energy', volumeMl: 250, priceSek: 5.9 }, [
    ['classic', 'Classic', 'Classic', 'Ks', '#1C1D22', '#F29A1E', 80],
    ['zero', 'Zero', 'Classic, sugar free', 'Kz', '#E2E5EA', '#F29A1E', 80],
  ]),
  ...line({ slug: 'kong-strong', brand: 'Kong Strong', pattern: 'steps', category: 'energy', volumeMl: 500, priceSek: 9.9 }, [
    ['colossus', 'Colossus', 'Classic', 'Kc', '#2A2C34', '#F2C230', 160],
  ]),
];
