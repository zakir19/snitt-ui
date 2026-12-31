import type { PieceMeta } from '../kit/meta.ts';
import { CaliperGap } from './caliper-gap.tsx';

export const meta: PieceMeta = {
  title: 'Caliper gap',
  summary: 'Drag a caliper jaw over the bars and let go: it snaps shut on the end of one, and the two jaws read how far apart they are.',
  play: 'drag',
  mood: 'quiet',
  tags: ['chart', 'bar', 'difference', 'compare', 'caliper'],
  height: 420,
  film: ['drag:-170,0:Second jaw', 'wait:900', 'drag:80,0:First jaw'],
};

const sold = [
  { name: 'Rain jackets', value: 1240 },
  { name: 'Fleece', value: 860 },
  { name: 'Day packs', value: 710 },
  { name: 'Hiking boots', value: 480 },
  { name: 'Tents', value: 220 },
];

export default function Demo() {
  return (
    <div style={{ width: '100%', maxWidth: 480 }}>
      <CaliperGap label="Items sold in November" data={sold} unit="sold" />
    </div>
  );
}
