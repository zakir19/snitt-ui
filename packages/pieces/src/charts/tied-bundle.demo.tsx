import type { PieceMeta } from '../kit/meta.ts';
import { TiedBundle } from './tied-bundle.tsx';

export const meta: PieceMeta = {
  title: 'Tied bundle',
  summary: 'Drag a share goal and a strap ties up the fewest large bars that reach it, laid end to end, with a tag saying how few.',
  play: 'drag',
  mood: 'quiet',
  tags: ['chart', 'bar', 'pareto', 'share', 'goal'],
  height: 480,
  film: ['drag:90,0:Share goal', 'wait:900', 'drag:-130,0:Share goal'],
};

const sales = [
  { name: 'Rain jackets', value: 312 },
  { name: 'Hiking boots', value: 221 },
  { name: 'Fleece', value: 164 },
  { name: 'Day packs', value: 118 },
  { name: 'Wool socks', value: 74 },
  { name: 'Tents', value: 56 },
  { name: 'Gaiters', value: 32 },
  { name: 'Mittens', value: 23 },
];

export default function Demo() {
  return (
    <div style={{ width: '100%', maxWidth: 480 }}>
      <TiedBundle label="Sales by product in December, in thousands of kronor" data={sales} unit="sales" />
    </div>
  );
}
