import type { PieceMeta } from '../kit/meta.ts';
import { SettlingJar } from './settling-jar.tsx';

export const meta: PieceMeta = {
  title: 'Settling jar',
  summary: 'Shake the stacked area and the steadiest layer sinks to the floor first, then the next, until the jumpy ones ride on top.',
  play: 'click',
  mood: 'quiet',
  tags: ['chart', 'stacked area', 'variance', 'sort', 'sediment'],
  height: 440,
};

const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const sales = [
  { name: 'Skis', values: [64, 52, 30, 10, 4, 2, 3, 5, 14, 30, 58, 80] },
  { name: 'Tents', values: [4, 6, 14, 30, 52, 66, 48, 30, 16, 8, 6, 10] },
  { name: 'Boots', values: [34, 36, 33, 37, 35, 34, 36, 33, 37, 35, 36, 34] },
  { name: 'Shells', values: [30, 25, 33, 27, 22, 17, 16, 23, 34, 40, 38, 36] },
];

export default function Demo() {
  return (
    <div style={{ width: '100%', maxWidth: 520 }}>
      <SettlingJar label="Sales by department through the year, thousands of euro" data={sales} steps={months} unit="thousand euro" />
    </div>
  );
}
