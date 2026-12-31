import type { PieceMeta } from '../kit/meta.ts';
import { SplitRibbon } from './split-ribbon.tsx';

export const meta: PieceMeta = {
  title: 'Split ribbon',
  summary: 'Drag the replay and two running totals race, with a ribbon between them that turns over wherever the lead changes hands.',
  play: 'drag',
  mood: 'quiet',
  tags: ['chart', 'race', 'compare', 'year over year', 'cumulative'],
  height: 420,
};

const weeks = [
  [0, 0], [72, 24], [138, 62], [152, 122], [164, 214], [196, 292], [334, 300], [438, 334], [452, 404], [462, 500], [486, 548], [610, 566], [668, 578],
].map(([now = 0, then = 0], i) => ({ name: i ? `Week ${i}` : 'Start', now, then }));

export default function Demo() {
  return (
    <div style={{ width: '100%', maxWidth: 520 }}>
      <SplitRibbon label="Parkas sold since 1 October, this year against last" data={weeks} start={0.45} />
    </div>
  );
}
