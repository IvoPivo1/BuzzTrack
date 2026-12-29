import { longDay } from '@/domain/dates';
import { formatMg, formatMoney, formatMoneyTotal, formatNumber, formatVolume, plural } from '@/domain/format';
import type { SlideId, Winner, Wrapped } from '@/domain/wrapped';

export interface SlideText {
  /** Small line above the figure. */
  lead: string;
  /** The figure or name the slide is about. */
  main: string;
  /** Sentences below it. */
  rest: string[];
}

const list = (names: string[]) =>
  names.length < 2 ? names.join('') : `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`;

/** "Level with Red Bull and NOCCO." Nothing when there is a clear winner. */
function tie<T>(winner: Winner<T>, nameOf: (item: T) => string): string[] {
  if (winner.tied.length === 0) return [];
  if (winner.tied.length > 2) return [`Level with ${winner.tied.length} others.`];
  return [`Level with ${list(winner.tied.map(nameOf))}.`];
}

const notCounted = (n: number, what: string) => (n > 0 ? [`${plural(n, 'drink')} without ${what} ${n === 1 ? "isn't" : "aren't"} counted.`] : []);

/** Vessels for picturing a volume. Plain arithmetic, so the comparison is always true. */
export function vesselFor(ml: number) {
  const litres = ml / 1000;
  if (litres < 10) return { kind: 'bottle', unit: 1, count: litres, one: 'one-litre bottle', many: 'one-litre bottles' } as const;
  if (litres < 100) return { kind: 'bucket', unit: 10, count: litres / 10, one: 'ten-litre bucket', many: 'ten-litre buckets' } as const;
  return { kind: 'tub', unit: 150, count: litres / 150, one: '150-litre bathtub', many: '150-litre bathtubs' } as const;
}

/** All words on a slide. Screen readers read the same ones. */
export function textOf(id: SlideId, w: Wrapped): SlideText {
  const t = w.totals;
  switch (id) {
    case 'intro':
      return {
        lead: w.isSample ? 'A sample of' : 'Your',
        main: w.kind === 'month' ? `${w.name} mini Wrapped` : `${w.year} Energy Wrapped`,
        rest: [w.running ? `The ${w.kind} so far, up to ${longDay(w.through)}.` : `The whole ${w.kind}, one can at a time.`],
      };
    case 'drinks':
      return {
        lead: w.running ? `So far in ${w.name} you had` : `In ${w.name} you had`,
        main: formatNumber(t.drinks),
        rest: [t.drinks === 1 ? 'energy drink' : 'energy drinks'],
      };
    case 'caffeine':
      return {
        lead: 'Caffeine in them',
        main: formatMg(t.caffeineMg),
        rest: [`About ${formatMg(w.caffeinePerDay ?? 0)} a day over ${plural(w.days, 'day')}.`, ...notCounted(t.unknownCaffeine, 'a caffeine figure')],
      };
    case 'volume': {
      const vessel = vesselFor(t.volumeMl);
      const count = formatNumber(vessel.count, 1);
      return { lead: 'Poured into one place', main: formatVolume(t.volumeMl), rest: [`That fills ${count} ${count === '1' ? vessel.one : vessel.many}.`] };
    }
    case 'money':
      return {
        lead: 'It cost you',
        main: formatMoneyTotal(t.spend, w.currency),
        rest: [`${formatMoney(w.pricePerDrink ?? 0, w.currency)} a drink on average.`, ...notCounted(t.unknownPrice, 'a price')],
      };
    case 'brand': {
      const { item } = w.brand;
      const only = w.brands.length === 1;
      return {
        lead: 'Your top brand',
        main: item.label,
        rest: [
          only ? 'The only brand you had.' : `${plural(item.count, 'drink')}, ${formatNumber(item.share * 100)}% of the year.`,
          ...tie(w.brand, (b) => b.label),
        ],
      };
    }
    case 'product': {
      const { item } = w.product;
      if (item.count === 1) {
        return { lead: 'Your favourite', main: 'All of them', rest: ["You never had the same drink twice, so there's no favourite yet."] };
      }
      const { first, last } = w.productDates;
      return {
        lead: 'Your favourite',
        main: item.label,
        rest: [
          `${item.sample.brand}, ${formatNumber(item.count)} times.`,
          first === last ? `All on ${longDay(first)}.` : `First on ${longDay(first)}, last on ${longDay(last)}.`,
          ...tie(w.product, (p) => p.label),
        ],
      };
    }
    case 'month': {
      const { item } = w.month;
      const name = item.title.split(' ')[0];
      return {
        lead: 'Your most active month',
        main: name,
        rest: item.value === t.drinks
          ? ['Every drink you logged was in this month.']
          : [`${plural(item.value, 'drink')} out of ${formatNumber(t.drinks)}.`, ...tie(w.month, (m) => m.title.split(' ')[0])],
      };
    }
    case 'habits':
      return {
        lead: 'In an average week',
        main: plural(Number((w.perWeek ?? 0).toFixed(1)), 'drink').replace(/^\S+/, formatNumber(w.perWeek ?? 0, 1)),
        rest: [
          `That's ${formatNumber(w.perDay, w.perDay < 0.1 ? 2 : 1)} a day.`,
          w.weekday.tied.length === 0
            ? `${w.weekday.item.title} is your day, with ${formatNumber(w.weekday.item.value)}.`
            : `${list([w.weekday.item, ...w.weekday.tied].slice(0, 7).map((d) => d.title))} share the top spot.`,
        ],
      };
    case 'collection': {
      const c = w.collection;
      return {
        lead: 'Your collection',
        main: plural(c.different, 'can'),
        rest: [
          `${c.different === 1 ? 'One drink' : `${formatNumber(c.different)} different drinks`} this year, ${c.newFinds === c.different ? (c.different === 1 ? 'new to you' : 'all new to you') : c.newFinds === 0 ? 'none of them new to you' : `${formatNumber(c.newFinds)} new to you`}.`,
          `${Math.floor(c.completion * 100)}% of the catalogue found: ${c.discovered} of ${c.catalogueSize}.`,
        ],
      };
    }
    case 'summary':
      return { lead: '', main: `Your ${w.name}`, rest: [] };
  }
}

/** One paragraph for screen readers. The summary slide lists everything on the poster. */
export function spokenOf(id: SlideId, w: Wrapped): string {
  if (id === 'summary') return `${w.isSample ? 'Sample summary' : 'Summary'} of ${w.name}. ${factsOf(w).map((f) => `${f.label}: ${f.value}`).join('. ')}`;
  const { lead, main, rest } = textOf(id, w);
  return [`${lead} ${main}.`, ...rest].join(' ');
}

/** What the shared picture says. Unknown figures are left out. */
export function factsOf(w: Wrapped): { label: string; value: string }[] {
  const facts: ({ label: string; value: string } | false)[] = [
    { label: 'Drinks', value: formatNumber(w.totals.drinks) },
    { label: 'Volume', value: formatVolume(w.totals.volumeMl) },
    w.caffeinePerDay !== null && { label: 'Caffeine', value: formatMg(w.totals.caffeineMg) },
    w.pricePerDrink !== null && { label: 'Spent', value: formatMoneyTotal(w.totals.spend, w.currency) },
    { label: 'Top brand', value: w.brand.item.label },
    w.product.item.count > 1 && { label: 'Favourite', value: w.product.item.label },
    w.kind === 'year' && { label: 'Top month', value: w.month.item.title.split(' ')[0] },
    { label: 'Different drinks', value: formatNumber(w.collection.different) },
    w.kind === 'month' && w.collection.newFinds > 0 && { label: 'New finds', value: formatNumber(w.collection.newFinds) },
  ];
  return facts.filter((f) => f !== false);
}
