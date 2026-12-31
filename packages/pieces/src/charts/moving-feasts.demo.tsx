import type { PieceMeta } from '../kit/meta.ts';
import { noise } from '../kit/random.ts';
import { MovingFeasts } from './moving-feasts.tsx';

export const meta: PieceMeta = {
  title: 'Moving feasts',
  summary: 'Holidays fall on other dates each year, and pinning one stretches last year’s calendar until the two peaks stand on the same spot.',
  play: 'click',
  mood: 'quiet',
  tags: ['chart', 'compare', 'year', 'calendar', 'align'],
  height: 440,
};

// Day 0 is 1 March. Easter was 20 April last year and is 5 April this year.
const feasts = [
  { name: 'Easter', now: 35, then: 50 },
  { name: 'Heatwave', now: 78, then: 62 },
];
const year = (seed: number, easter: number, heat: number, size: number): number[] =>
  Array.from({ length: 100 }, (_, index) => {
    const peak = (at: number, high: number, wide: number): number => high * Math.exp(-(((index - at) / wide) ** 2));
    return Math.round((110 + index * 0.5 + peak(easter, 190, 4.5) + peak(heat, 150, 5.5) + (noise(index / 3, seed) - 0.5) * 50) * size);
  });
const day = (index: number): string => (index < 31 ? `${index + 1} Mar` : index < 61 ? `${index - 30} Apr` : index < 92 ? `${index - 60} May` : `${index - 91} Jun`);

export default function Demo() {
  return (
    <div style={{ width: '100%', maxWidth: 540 }}>
      <MovingFeasts label="Orders per day in spring, this year and last" now={year(2, 35, 78, 1.08)} then={year(9, 50, 62, 1)} feasts={feasts} day={day} unit="orders" />
    </div>
  );
}
