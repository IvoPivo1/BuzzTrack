import { useState, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Can } from '@/components/drinks/Can';
import { MiniCanRow, shelve } from '@/components/drinks/MiniCans';
import { Text } from '@/components/ui/Text';
import { formatMg, formatMoney, formatMoneyTotal, formatNumber, formatVolume } from '@/domain/format';
import type { CanArt, Product } from '@/domain/types';
import type { SlideId, Wrapped } from '@/domain/wrapped';
import { brand, radius, space } from '@/theme/tokens';

import { DayDots, MonthDots, Vessels, ZigZag } from './art';
import { Drop, Grow, useCountUp } from './motion';
import { spokenOf, textOf } from './text';
import { colorsOf, displaySize, PURPLE } from './theme';

/** Room for the progress bars and buttons above every slide. */
export const HEADER_SPACE = 72;
const PADDING = 24;
/** One can per drink stays readable up to here. Beyond it, a can stands for several. */
const MAX_WALL = 160;

interface Box {
  w: number;
  h: number;
}

interface Props {
  id: Exclude<SlideId, 'summary'>;
  wrapped: Wrapped;
  catalogue: readonly Product[];
  width: number;
}

export function Slide({ id, wrapped, catalogue, width }: Props) {
  const insets = useSafeAreaInsets();
  const { ink } = colorsOf(id, wrapped);
  const text = textOf(id, wrapped);
  const inner = Math.min(width, 560) - PADDING * 2;
  const notes = extraNotes(id, wrapped);
  return (
    <View
      // The player reads the slide out, so nothing in here is a stop of its own.
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      accessibilityLabel={spokenOf(id, wrapped)}
      style={{
        flex: 1, width: '100%', maxWidth: 560, alignSelf: 'center', paddingHorizontal: PADDING,
        paddingTop: insets.top + HEADER_SPACE, paddingBottom: insets.bottom + space.xl, gap: space.xl,
      }}>
      <View style={{ gap: space.xs }}>
        <Text variant="heading" color={ink}>
          {text.lead}
        </Text>
        <Headline id={id} wrapped={wrapped} text={text.main} width={inner} ink={ink} />
        {[...text.rest, ...notes].map((line, i) => (
          <Text key={line} variant={i === 0 ? 'strong' : 'body'} color={ink}>
            {line}
          </Text>
        ))}
      </View>
      <Measured>{(box) => <Art id={id} wrapped={wrapped} catalogue={catalogue} box={box} ink={ink} />}</Measured>
    </View>
  );
}

function extraNotes(id: SlideId, w: Wrapped): string[] {
  if (id === 'drinks') {
    const per = Math.ceil(w.cans.length / MAX_WALL);
    return [per === 1 ? 'Every can below is one of them, in the order you had them.' : `Every can below stands for ${per} of them.`];
  }
  if (id === 'caffeine') return ['Each dot is a day. The bigger the dot, the more caffeine.'];
  return [];
}

/** Gives its child the space that is left on the slide. */
function Measured({ children }: { children: (box: Box) => ReactNode }) {
  const [box, setBox] = useState<Box | null>(null);
  return (
    <View
      style={{ flex: 1 }}
      onLayout={(e) => {
        const { width: w, height: h } = e.nativeEvent.layout;
        setBox({ w: Math.floor(w), h: Math.floor(h) });
      }}>
      {box && box.h > 40 ? children(box) : null}
    </View>
  );
}

/** What a figure is made of, so that it can count up. */
function figureOf(id: SlideId, w: Wrapped): { value: number; format: (n: number) => string } | null {
  switch (id) {
    case 'drinks':
      return { value: w.totals.drinks, format: (n) => formatNumber(n) };
    case 'caffeine':
      return { value: w.totals.caffeineMg, format: formatMg };
    case 'volume':
      return { value: w.totals.volumeMl, format: formatVolume };
    case 'money':
      return { value: w.totals.spend, format: (n) => formatMoneyTotal(Number.isInteger(w.totals.spend) ? Math.round(n) : n, w.currency) };
    default:
      return null;
  }
}

function Headline({ id, wrapped, text, width, ink }: { id: SlideId; wrapped: Wrapped; text: string; width: number; ink: string }) {
  const figure = figureOf(id, wrapped);
  if (figure) return <Counter {...figure} final={text} width={width} ink={ink} />;
  if (id === 'intro') {
    // One size for all three words, set by the longest. "September" is longer than "Wrapped".
    const longest = text.split(' ').reduce((a, b) => (b.length > a.length ? b : a));
    const size = displaySize(longest, width, 76);
    return text.split(' ').map((word) => (
      <Text key={word} color={ink} maxFontSizeMultiplier={1} numberOfLines={1} style={size}>
        {word}
      </Text>
    ));
  }
  // Long names break into words rather than shrinking to nothing.
  const longest = text.split(' ').reduce((a, b) => (b.length > a.length ? b : a));
  const oneLine = displaySize(text, width, 64);
  const style = oneLine.fontSize >= 34 ? oneLine : displaySize(longest, width, 42);
  return (
    <Text color={ink} maxFontSizeMultiplier={1} numberOfLines={3} style={style}>
      {text}
    </Text>
  );
}

function Counter({ value, format, final, width, ink }: { value: number; format: (n: number) => string; final: string; width: number; ink: string }) {
  const shown = useCountUp(value);
  return (
    <Text color={ink} maxFontSizeMultiplier={1} numberOfLines={1} style={[displaySize(final, width, 128), { fontVariant: ['tabular-nums'] }]}>
      {shown === value ? final : format(shown)}
    </Text>
  );
}

function Art({ id, wrapped: w, catalogue, box, ink }: { id: Props['id']; wrapped: Wrapped; catalogue: readonly Product[]; box: Box; ink: string }) {
  switch (id) {
    case 'intro':
      return <Fan w={w} box={box} />;
    case 'drinks': {
      const per = Math.ceil(w.cans.length / MAX_WALL);
      return <Wall cans={w.cans.filter((_, i) => i % per === 0).map((c) => c.art)} box={box} />;
    }
    case 'caffeine':
      if (w.kind === 'month') return <MonthDots dots={w.dots} width={box.w} height={box.h} ink={ink} />;
      return <DayDots dots={w.dots} width={box.w} height={box.h} ink={ink} />;
    case 'volume':
      return <Vessels ml={w.totals.volumeMl} width={box.w} height={box.h} ink={ink} liquid={PURPLE} />;
    case 'money':
      return <Receipt w={w} box={box} />;
    case 'brand':
      return <Podium w={w} box={box} />;
    case 'product':
      return w.product.item.count > 1 ? <Portrait w={w} box={box} /> : <Fan w={w} box={box} />;
    case 'month':
      return <Months w={w} box={box} ink={ink} />;
    case 'habits':
      return <Week w={w} box={box} ink={ink} />;
    case 'collection': {
      const active = catalogue.filter((p) => p.active);
      // A huge catalogue can't be drawn whole. Then only what was found is shown.
      const shown = active.length <= MAX_WALL ? active : active.filter((p) => w.collection.foundIds.has(p.id)).slice(0, MAX_WALL);
      return <Wall cans={shown.map((p) => (w.collection.foundIds.has(p.id) ? p.art : null))} box={box} outline="#2AA6DB" />;
    }
  }
}

/** The year's favourites, standing on the bottom edge of the screen. */
function Fan({ w, box }: { w: Wrapped; box: Box }) {
  const cans = w.products.slice(0, 3).map((p) => p.sample);
  // The leader in the middle, in front.
  const order = cans.length === 3 ? [1, 0, 2] : cans.map((_, i) => i);
  const height = Math.min(box.h * 1.02, box.w * 0.92);
  return (
    <View style={[styles.end, { flexDirection: 'row', justifyContent: 'center', marginBottom: -height * 0.2 }]}>
      {order.map((can, place) => {
        const side = cans.length === 3 ? place - 1 : cans.length === 2 ? place * 2 - 1 : 0;
        return (
          <Drop key={can} delay={can * 130} from={height * 0.5} style={{ marginHorizontal: -height * 0.05, zIndex: can === 0 ? 1 : 0 }}>
            <View style={{ transform: [{ rotate: `${side * 11}deg` }] }}>
              <Can product={cans[can]} height={height * (can === 0 ? 1 : 0.84)} />
            </View>
          </Drop>
        );
      })}
    </View>
  );
}

function Wall({ cans, box, outline }: { cans: (CanArt | null)[]; box: Box; outline?: string }) {
  const shelf = shelve(cans.length, box.w, box.h, 84);
  const rows = Array.from({ length: Math.ceil(cans.length / shelf.columns) }, (_, r) => cans.slice(r * shelf.columns, (r + 1) * shelf.columns));
  const pause = Math.min(120, 900 / rows.length);
  return (
    <View>
      {rows.map((row, r) => (
        <Drop key={r} delay={r * pause} style={{ height: shelf.rowHeight }}>
          <MiniCanRow cans={row} size={shelf.size} gap={shelf.gap} outline={outline} />
        </Drop>
      ))}
    </View>
  );
}

/** Spending as the thing you get when you spend. */
function Receipt({ w, box }: { w: Wrapped; box: Box }) {
  const lines = Math.max(1, Math.min(5, Math.floor((box.h - 150) / 32)));
  const items = w.brandsBySpend;
  const shown = items.length > lines ? items.slice(0, lines - 1) : items;
  const rest = items.slice(shown.length).reduce((sum, i) => sum + Math.round(i.spend * 100), 0) / 100;
  const width = Math.min(box.w, 360);
  return (
    <View style={{ overflow: 'hidden', alignItems: 'center', flex: 1 }}>
      <Drop delay={150} from={-box.h}>
        <View style={{ width, backgroundColor: '#FFFFFF', paddingHorizontal: space.xl, paddingTop: space.xl, paddingBottom: space.md }}>
          <Text variant="heading" color={brand.night} style={{ marginBottom: space.sm }}>
            Energy drinks, {w.name}
          </Text>
          {shown.map((b) => (
            <Line key={b.key} label={`${formatNumber(b.count)} × ${b.label}`} value={formatMoneyTotal(b.spend, w.currency)} />
          ))}
          {rest > 0 ? <Line label="Other brands" value={formatMoneyTotal(rest, w.currency)} /> : null}
          <View style={{ borderTopWidth: 2, borderColor: brand.night, borderStyle: 'dashed', marginTop: space.sm, paddingTop: space.sm }}>
            <Line label="Total" value={formatMoneyTotal(w.totals.spend, w.currency)} strong />
            <Line label="Average" value={formatMoney(w.pricePerDrink ?? 0, w.currency)} />
          </View>
        </View>
        <ZigZag width={width} color="#FFFFFF" />
      </Drop>
    </View>
  );
}

function Line({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  return (
    <View style={styles.line}>
      <Text variant={strong ? 'strong' : 'body'} color={brand.night} numberOfLines={1} style={{ flexShrink: 1 }}>
        {label}
      </Text>
      <Text variant={strong ? 'strong' : 'body'} color={brand.night} style={{ fontVariant: ['tabular-nums'] }}>
        {value}
      </Text>
    </View>
  );
}

/** Top three brands. The height of each step is its real share of the first one. */
function Podium({ w, box }: { w: Wrapped; box: Box }) {
  const top = w.brands.slice(0, 3);
  const can = Math.min(box.h * 0.38, 170);
  const tallest = box.h - can;
  const width = Math.min(150, (box.w - space.sm * (top.length - 1)) / Math.max(2, top.length));
  return (
    <View style={[styles.end, { flexDirection: 'row', gap: space.sm }]}>
      {top.map((b, i) => (
        <View key={b.key} style={{ width, alignItems: 'center' }}>
          <Drop delay={420 + i * 140}>
            <Can product={b.sample} height={can} />
          </Drop>
          <Grow delay={i * 140} height={Math.max(56, tallest * (b.count / top[0].count))} style={[styles.step, { backgroundColor: i === 0 ? brand.night : 'rgba(21,21,31,0.2)' }]}>
            <Text variant="figure" color={i === 0 ? '#FFFFFF' : brand.night} numberOfLines={1} adjustsFontSizeToFit>
              {formatNumber(b.count)}
            </Text>
            <Text variant="small" color={i === 0 ? '#FFFFFF' : brand.night} numberOfLines={1}>
              {b.label}
            </Text>
          </Grow>
        </View>
      ))}
    </View>
  );
}

/** The favourite, larger than the screen has room for. */
function Portrait({ w, box }: { w: Wrapped; box: Box }) {
  const height = Math.min(box.h * 1.25, box.w * 1.5);
  return (
    <View style={{ flex: 1, alignItems: 'center' }}>
      <Drop delay={0} from={height * 0.6}>
        <View style={{ transform: [{ rotate: '10deg' }] }}>
          <Can product={w.product.item.sample} height={height} />
        </View>
      </Drop>
    </View>
  );
}

function Months({ w, box, ink }: { w: Wrapped; box: Box; ink: string }) {
  const top = w.month.item.value;
  const tallest = box.h - 52;
  const best = new Set([w.month.item.key, ...w.month.tied.map((m) => m.key)]);
  return (
    <View style={[styles.end, { flexDirection: 'row', gap: 4 }]}>
      {w.months.map((m, i) => (
        <View key={m.key} style={{ flex: 1, alignItems: 'center' }}>
          {best.has(m.key) ? (
            <Drop delay={i * 45 + 260} from={14}>
              <Text variant="strong" color={ink} maxFontSizeMultiplier={1.1}>
                {formatNumber(m.value)}
              </Text>
            </Drop>
          ) : null}
          <Grow
            delay={i * 45}
            height={Math.max(3, (m.value / top) * tallest)}
            style={{ borderRadius: 8, backgroundColor: best.has(m.key) ? brand.lime : 'rgba(255,255,255,0.36)' }}
          />
          <Text variant="label" color={ink} maxFontSizeMultiplier={1.1} style={{ marginTop: space.xs }}>
            {m.label}
          </Text>
        </View>
      ))}
    </View>
  );
}

/** Seven bubbles. Their area is the number of drinks on that weekday. */
function Week({ w, box, ink }: { w: Wrapped; box: Box; ink: string }) {
  const top = w.weekday.item.value;
  const cell = Math.min(box.w / 4, box.h / 2 - 28);
  const best = new Set([w.weekday.item.key, ...w.weekday.tied.map((d) => d.key)]);
  const row = (days: typeof w.weekdays, shift: number) => (
    <View style={{ flexDirection: 'row', marginLeft: shift }}>
      {days.map((d) => {
        const size = Math.sqrt(d.value / top) * (cell - 4);
        const on = best.has(d.key);
        return (
          <Drop key={d.key} delay={Number(d.key) * 80} from={cell} style={{ width: cell, height: cell + 28, alignItems: 'center' }}>
            <View style={{ height: cell, justifyContent: 'center' }}>
              <View style={[styles.bubble, { width: size, height: size, borderRadius: size / 2, backgroundColor: on ? ink : 'rgba(21,21,31,0.2)' }]}>
                {size > 30 ? (
                  <Text variant="strong" color={on ? brand.orange : ink} maxFontSizeMultiplier={1.1}>
                    {formatNumber(d.value)}
                  </Text>
                ) : null}
              </View>
            </View>
            <Text variant="label" color={ink} maxFontSizeMultiplier={1.1}>
              {d.label}
            </Text>
          </Drop>
        );
      })}
    </View>
  );
  return (
    <View style={{ flex: 1, justifyContent: 'center' }}>
      {row(w.weekdays.slice(0, 4), 0)}
      {row(w.weekdays.slice(4), cell / 2)}
    </View>
  );
}

const styles = StyleSheet.create({
  end: { flex: 1, alignItems: 'flex-end' },
  line: { flexDirection: 'row', justifyContent: 'space-between', gap: space.md, minHeight: 28, alignItems: 'center' },
  step: { borderTopLeftRadius: radius.control, borderTopRightRadius: radius.control, padding: space.md, overflow: 'hidden' },
  bubble: { alignItems: 'center', justifyContent: 'center' },
});
