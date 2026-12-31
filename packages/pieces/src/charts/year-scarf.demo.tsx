import { createRandom } from '../kit/random.ts';
import { Scroller } from '../kit/scroller.tsx';
import type { PieceMeta } from '../kit/meta.ts';
import { YearScarf } from './year-scarf.tsx';

export const meta: PieceMeta = {
  title: 'Year scarf',
  summary: 'Each day is one knitted row, darker for more, scrolling knits the year, and pointing at a row pulls its yarn loose with the figure on the end.',
  play: 'scroll',
  mood: 'loud',
  tags: ['chart', 'calendar', 'heatmap', 'knitting', 'scroll'],
  height: 400,
};

const months = [['Jan', 31], ['Feb', 28], ['Mar', 31], ['Apr', 30], ['May', 31], ['Jun', 30], ['Jul', 31], ['Aug', 31], ['Sep', 30], ['Oct', 31], ['Nov', 30], ['Dec', 31]] as const;
const chance = createRandom(12);
// Busy at both ends of the year, quiet in July, more at the weekend.
const days = months
  .flatMap(([month, length]) => Array.from({ length }, (_, index) => `${index + 1} ${month}`))
  .map((name, index) => ({ name, value: Math.round(20 + 34 * (1 + Math.cos((index / 365) * Math.PI * 2)) + ((index + 3) % 7 > 4 ? 22 : 0) + chance() * 24) }));

export default function Demo() {
  return (
    <Scroller label="Parcels sent each day of the year" height={370} style={{ maxWidth: 360 }}>
      <div style={{ paddingBlock: '30px 120px' }}>
        <YearScarf label="Parcels sent each day in 2026" days={days} unit="parcels" />
      </div>
    </Scroller>
  );
}
