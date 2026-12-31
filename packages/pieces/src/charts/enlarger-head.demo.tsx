import type { PieceMeta } from '../kit/meta.ts';
import { noise } from '../kit/random.ts';
import { EnlargerHead } from './enlarger-head.tsx';

export const meta: PieceMeta = {
  title: 'Enlarger head',
  summary: 'Frame a span on a negative strip and a cone of light throws it large onto the paper below, from higher up the tighter you frame it.',
  play: 'drag',
  mood: 'loud',
  tags: ['chart', 'zoom', 'range', 'brush', 'darkroom'],
  height: 420,
};

// Ninety days of orders: weekends are quiet, a sale in late October and the run up to Christmas.
const months = [
  ['Oct', 31],
  ['Nov', 30],
  ['Dec', 29],
] as const;
const data = months
  .flatMap(([month, days]) => Array.from({ length: days }, (_, day) => `${day + 1} ${month}`))
  .map((name, index) => {
    const sale = 70 * Math.exp(-(((index - 27) / 3) ** 2));
    const weekend = index % 7 === 2 || index % 7 === 3 ? -26 : 0;
    return { name, value: Math.round(70 + index * 0.7 + noise(index / 3, 5) * 44 + sale + weekend) };
  });

export default function Demo() {
  return (
    <div style={{ width: '100%', maxWidth: 480 }}>
      <EnlargerHead label="Orders per day since October" data={data} unit="orders" frame={[18, 40]} />
    </div>
  );
}
