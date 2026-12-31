import type { PieceMeta } from '../kit/meta.ts';
import { ThawingFigures } from './thawing-figures.tsx';

export const meta: PieceMeta = {
  title: 'Thawing figures',
  summary: 'Figures that may still change stand as frost, and once confirmed they melt to their true height and leave a notch where they first stood.',
  play: 'loop',
  mood: 'quiet',
  tags: ['chart', 'bar', 'provisional', 'revision', 'ice'],
  height: 370,
};

const data = [
  { name: 'W45', value: 238 },
  { name: 'W46', value: 259 },
  { name: 'W47', value: 344 },
  { name: 'W48', value: 301 },
  { name: 'W49', value: 268, first: 331 },
  { name: 'W50', value: 297, first: 362 },
  { name: 'W51', value: 356, first: 290 },
  { name: 'W52', value: 243, first: 318 },
];

export default function Demo() {
  return (
    <div style={{ width: '100%', maxWidth: 520 }}>
      <ThawingFigures label="Boots sold, net" data={data} unit="pairs" />
    </div>
  );
}
