import type { PieceMeta } from '../kit/meta.ts';
import { FanDeckColumns } from './fan-deck-columns.tsx';

export const meta: PieceMeta = {
  title: 'Fan deck columns',
  summary: 'The spare columns of a narrow table are blades riveted at one corner, and swinging one flat turns its values into every row.',
  play: 'click',
  mood: 'quiet',
  tags: ['table', 'columns', 'mobile', 'compare', 'fan'],
  height: 420,
  film: ['click:Price'],
};

const rows = [
  { name: 'Storm shell', values: ['38', '€289', '112', '4.8'] },
  { name: 'Fell trousers', values: ['12', '€149', '87', '4.6'] },
  { name: 'Wool liners', values: ['96', '€25', '240', '4.9'] },
  { name: 'Headlamp', values: ['7', '€59', '54', '4.3'] },
  { name: 'Trail socks', values: ['61', '€32', '198', '4.7'] },
];

export default function Demo() {
  return <FanDeckColumns title="Product" columns={['In stock', 'Price', 'Sold', 'Rating']} rows={rows} />;
}
