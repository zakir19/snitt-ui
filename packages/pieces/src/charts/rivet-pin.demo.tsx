import type { PieceMeta } from '../kit/meta.ts';
import { RivetPin } from './rivet-pin.tsx';

export const meta: PieceMeta = {
  title: 'Rivet pin',
  summary: 'Point at a date and every line swings like the sticks of a fan until they all pass through one rivet there, reading 100.',
  play: 'pointer',
  mood: 'loud',
  tags: ['chart', 'index', 'compare', 'line', 'rebase'],
  height: 420,
};

const days = Array.from({ length: 16 }, (_, i) => `${i + 1} Oct`);
const sales = [
  { name: 'Parkas', values: [40, 44, 43, 52, 61, 58, 70, 84, 80, 92, 104, 99, 112, 121, 118, 130] },
  { name: 'Boots', values: [90, 94, 101, 97, 108, 116, 112, 104, 98, 103, 96, 101, 109, 114, 108, 116] },
  { name: 'Sandals', values: [80, 72, 74, 63, 55, 57, 46, 40, 42, 35, 30, 33, 27, 25, 26, 22] },
];

export default function Demo() {
  return (
    <div style={{ width: '100%', maxWidth: 520 }}>
      <RivetPin label="Pairs and jackets sold per day in October" data={sales} steps={days} />
    </div>
  );
}
