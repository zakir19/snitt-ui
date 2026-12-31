import type { PieceMeta } from '../kit/meta.ts';
import { SundialScatter } from './sundial-scatter.tsx';

export const meta: PieceMeta = {
  title: 'Sundial scatter',
  summary: 'Each point is a standing pin whose shadow is a third number, and dragging the sun swings and stretches all the shadows together.',
  play: 'drag',
  mood: 'loud',
  tags: ['chart', 'scatter', 'bubble', 'shadow', 'sundial'],
  height: 360,
};

const jackets = [
  { name: 'Vind shell', x: 120, y: 3.9, size: 340 },
  { name: 'Fjäll parka', x: 320, y: 4.7, size: 90 },
  { name: 'Moss fleece', x: 80, y: 4.4, size: 420 },
  { name: 'Skare down', x: 270, y: 4.1, size: 210 },
  { name: 'Regn coat', x: 150, y: 4.6, size: 60 },
  { name: 'Ström anorak', x: 200, y: 3.6, size: 280 },
  { name: 'Lav vest', x: 90, y: 3.4, size: 130 },
  { name: 'Topp shell', x: 240, y: 4.8, size: 170 },
];

export default function Demo() {
  return (
    <div style={{ width: '100%', maxWidth: 520 }}>
      <SundialScatter label="Jackets by price, rating and stock" data={jackets} names={['Price, €', 'Rating', 'In stock']} />
    </div>
  );
}
