import { widgetMoments } from '@/domain/widget';

import { entry } from './fixtures';

const now = new Date(2026, 11, 29, 22, 15);

describe('widget', () => {
  it('shows only the drinks of today', () => {
    const [current] = widgetMoments(
      [entry('2026-12-29', { caffeineMg: 160 }), entry('2026-12-28', { caffeineMg: 80 })], now,
    );
    expect(current).toEqual({ date: now, props: { drinks: '1', unit: 'drink', caffeine: '160 mg caffeine', line: '1 drink, 160 mg' } });
  });

  it('starts over at midnight without the app', () => {
    const [, midnight, later] = widgetMoments([entry('2026-12-29')], now);
    expect(midnight.date).toEqual(new Date(2026, 11, 30));
    expect(midnight.props.line).toBe('0 drinks, 0 mg');
    expect(later.date.getTime()).toBeGreaterThan(midnight.date.getTime());
  });

  it('says when a caffeine value is missing', () => {
    const some = [entry('2026-12-29', { caffeineMg: 160 }), entry('2026-12-29', { caffeineMg: null })];
    expect(widgetMoments(some, now)[0].props.caffeine).toBe('At least 160 mg');
    expect(widgetMoments(some, now)[0].props.line).toBe('2 drinks, at least 160 mg');
    expect(widgetMoments(some.slice(1), now)[0].props.caffeine).toBe('Caffeine unknown');
  });
});
