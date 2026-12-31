import type { PieceMeta } from '../kit/meta.ts';
import { BraidedBump } from './braided-bump.tsx';

export const meta: PieceMeta = {
  title: 'Braided bump',
  summary: 'Ranks are cords that cross, the one overtaking on top, and pulling a name draws its cord tight and straight out of the braid.',
  play: 'click',
  mood: 'loud',
  tags: ['chart', 'bump', 'rank', 'rope', 'time'],
  height: 440,
  film: ['click:Rain shells', 'wait:1100', 'click:Rain shells'],
};

const series = [
  { name: 'Rain shells', ranks: [4, 3, 3, 1, 1, 1] },
  { name: 'Wool socks', ranks: [1, 1, 2, 3, 4, 2] },
  { name: 'Day packs', ranks: [2, 5, 4, 5, 2, 4] },
  { name: 'Boots', ranks: [3, 2, 1, 2, 3, 5] },
  { name: 'Tents', ranks: [5, 4, 5, 4, 5, 3] },
];

export default function Demo() {
  return (
    <div style={{ width: '100%', maxWidth: 500 }}>
      <BraidedBump label="Best sellers, July to December" steps={['Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']} series={series} />
    </div>
  );
}
