import type { PieceMeta } from '../kit/meta.ts';
import { AscentTally } from './ascent-tally.tsx';

export const meta: PieceMeta = {
  title: 'Ascent tally',
  summary: 'Drag a walker along a trail and every climb and fall drops onto its own counter, so a flat result still shows how much was walked.',
  play: 'drag',
  mood: 'loud',
  tags: ['chart', 'line', 'elevation', 'drag', 'net change'],
  height: 400,
};

const heights = [620, 668, 731, 702, 758, 822, 786, 724, 701, 760, 842, 884, 828, 790, 846, 797, 722, 688, 735, 779, 712, 655, 612, 598, 640];

export default function Demo() {
  return (
    <div style={{ width: '100%', maxWidth: 520 }}>
      <AscentTally label="Height along the Kebne loop, metres" heights={heights} />
    </div>
  );
}
