import type { PieceMeta } from '../kit/meta.ts';
import { MarginReference } from './margin-reference.tsx';

export const meta: PieceMeta = {
  title: 'Margin reference',
  summary: 'A table has a map margin, and two markers slide along its edges to name the square you are on with a letter and a number.',
  play: 'pointer',
  mood: 'quiet',
  tags: ['table', 'grid', 'map', 'coordinates', 'hover'],
  film: ['click:css=.sp-margin-reference tr:nth-child(2) td:nth-child(2) button', 'wait:700', 'click:css=.sp-margin-reference tr:nth-child(4) td:nth-child(4) button', 'wait:80'],
  height: 390,
};

const shelves = [
  ['Tents', 'Poles', '', 'Pegs'],
  ['Boots', 'Laces', 'Gaiters', 'Socks'],
  ['Shells', '', 'Fleece', 'Wool'],
  ['Packs', 'Straps', 'Zips', 'Thread'],
];

export default function Demo() {
  return <MarginReference label="Warehouse, aisle 3" cells={shelves} />;
}
