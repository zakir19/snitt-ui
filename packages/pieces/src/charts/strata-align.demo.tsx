import type { PieceMeta } from '../kit/meta.ts';
import { StrataAlign } from './strata-align.tsx';

export const meta: PieceMeta = {
  title: 'Strata align',
  summary: 'Press a layer in a row of stacked columns and every column slides until that layer stands on one level line, like drill cores.',
  play: 'press',
  mood: 'quiet',
  tags: ['chart', 'stacked', 'compare', 'layers', 'geology'],
  height: 420,
};

const shops = [
  { name: 'Lund', values: [34, 28, 16, 12] },
  { name: 'Visby', values: [18, 41, 22, 9] },
  { name: 'Umeå', values: [52, 23, 31, 14] },
  { name: 'Borås', values: [27, 19, 12, 26] },
  { name: 'Kiruna', values: [44, 37, 25, 18] },
];

export default function Demo() {
  return (
    <div style={{ width: '100%', maxWidth: 520 }}>
      <StrataAlign label="Sales by shop and department, thousands of euro" layers={['Shells', 'Fleece', 'Boots', 'Packs']} data={shops} />
    </div>
  );
}
