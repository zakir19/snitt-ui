import type { PieceMeta } from '../kit/meta.ts';
import { noise } from '../kit/random.ts';
import { LowWater } from './low-water.tsx';

export const meta: PieceMeta = {
  title: 'Low water',
  summary: 'Drag the water down over a year of days and the busy ones surface as islands, each run labelled with how many days it lasted.',
  play: 'drag',
  mood: 'loud',
  tags: ['chart', 'threshold', 'year', 'tide', 'runs'],
  height: 420,
};

const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const lengths = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];

// A shop that sells for winter: busy at both ends of the year, with a sale in June.
const days = months
  .flatMap((month, at) => Array.from({ length: lengths[at] ?? 30 }, (_, day) => `${day + 1} ${month}`))
  .map((name, index) => {
    const season = 45 * Math.cos((index / 365) * Math.PI * 2) + 112 * Math.exp(-(((index - 168) / 15) ** 2)) + 70 * Math.exp(-(((index - 262) / 8) ** 2)) + 55 * Math.exp(-(((index - 330) / 9) ** 2));
    return { name, value: Math.round(140 + season + (noise(index / 13, 3) - 0.5) * 100 + (noise(index / 3.1, 8) - 0.5) * 18) };
  });

export default function Demo() {
  return (
    <div style={{ width: '100%', maxWidth: 560 }}>
      <LowWater label="Orders per day in 2026" data={days} unit="orders" level={200} />
    </div>
  );
}
