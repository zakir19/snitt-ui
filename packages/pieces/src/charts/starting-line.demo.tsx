import type { PieceMeta } from '../kit/meta.ts';
import { StartingLine } from './starting-line.tsx';

export const meta: PieceMeta = {
  title: 'Starting line',
  summary: 'Each line begins at its own launch, and a button sends them all running back to one start line so they compare age for age.',
  play: 'click',
  mood: 'quiet',
  tags: ['chart', 'cohort', 'compare', 'launch', 'growth'],
  height: 440,
};

const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const jackets = [
  { name: 'Fjell shell', launch: 0, totals: [180, 420, 610, 790, 930, 1060, 1210, 1390, 1650, 1980, 2320, 2610] },
  { name: 'Dune fleece', launch: 3, totals: [240, 560, 850, 1080, 1270, 1500, 1790, 2060, 2240] },
  { name: 'Skog boots', launch: 7, totals: [390, 860, 1340, 1790, 2050] },
];

export default function Demo() {
  return (
    <div style={{ width: '100%', maxWidth: 520 }}>
      <StartingLine label="Units sold since each product launched" data={jackets} months={months} unit="units" />
    </div>
  );
}
