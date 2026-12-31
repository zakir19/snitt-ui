import { describe, expect, it } from 'vitest';
import { spring, SPRINGS, type SpringName } from './motion.ts';

const values = (easing: string): number[] =>
  easing.slice('linear('.length, -1).split(', ').map((stop) => Number(stop.split(' ')[0]));

describe('spring', () => {
  it.each(Object.keys(SPRINGS) as SpringName[])('%s starts at 0, ends at 1 and stays under 700 ms', (name) => {
    const { duration, easing } = spring(name);
    const stops = values(easing);
    expect(stops[0]).toBe(0);
    expect(stops.at(-1)).toBe(1);
    expect(duration).toBeLessThanOrEqual(700);
    expect(stops.length).toBeLessThan(30);
  });

  it('overshoots with bounce, and never without', () => {
    expect(Math.max(...values(spring({ bounce: 0.4, duration: 400 }).easing))).toBeGreaterThan(1.05);
    expect(Math.max(...values(spring({ bounce: 0, duration: 400 }).easing))).toBeLessThanOrEqual(1);
  });

  it('carries on from a speed: faster at first, further past the end', () => {
    const calm = values(spring({ bounce: 0.2, duration: 400 }).easing);
    const thrown = values(spring({ bounce: 0.2, duration: 400 }, 30).easing);
    expect(Math.max(...thrown)).toBeGreaterThan(Math.max(...calm) + 0.05);
    const against = values(spring({ bounce: 0.2, duration: 400 }, -6).easing);
    expect(Math.min(...against)).toBeLessThan(0);
  });

  it('is nearly there halfway, so it feels quick even while it settles', () => {
    const { easing } = spring('move');
    const halfway = easing
      .slice('linear('.length, -1)
      .split(', ')
      .map((stop) => stop.split(' '))
      .filter(([, at]) => at && Number.parseFloat(at) <= 50)
      .at(-1);
    expect(Number(halfway?.[0])).toBeGreaterThan(0.9);
  });
});
