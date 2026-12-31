import type { PieceMeta } from '../kit/meta.ts';
import { DarnedGap } from './darned-gap.tsx';

export const meta: PieceMeta = {
  title: 'Darned gap',
  summary: 'A line has a hole where days went uncounted, and a button darns it, thread by thread, with the estimate stitched on top.',
  play: 'click',
  mood: 'quiet',
  tags: ['chart', 'line', 'missing', 'estimate', 'textile'],
  height: 360,
};

const visitors = [212, 236, 228, 251, 268, 340, 322, 244, 259, null, null, null, null, 331, 318, 356, 342, 404, 447].map((value, index) => ({ name: `${index + 1} Dec`, value }));

export default function Demo() {
  return (
    <div style={{ width: '100%', maxWidth: 560 }}>
      <DarnedGap label="Visitors in the Uppsala shop, 1 to 19 December" data={visitors} unit="visitors" />
    </div>
  );
}
