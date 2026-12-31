import type { PieceMeta } from '../kit/meta.ts';
import { UnitRollover } from './unit-rollover.tsx';

export const meta: PieceMeta = {
  title: 'Unit rollover',
  summary: 'A distance grows in blocks of a hundred metres. When ten are full they are squeezed into one kilometre, the unit changes, and counting goes on.',
  play: 'load',
  mood: 'quiet',
  tags: ['counter', 'distance', 'kilometres', 'units', 'count up'],
  controls: { metres: { type: 'range', min: 600, max: 6400, step: 100, value: 4600, label: 'Metres' } },
  height: 240,
};

export default function Demo({ metres = 4600 }: { metres?: number }) {
  return <UnitRollover key={metres} metres={metres} label="Walked in the shop today" />;
}
