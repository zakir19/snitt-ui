import type { PieceMeta } from '../kit/meta.ts';
import { SpiritSlope } from './spirit-slope.tsx';

export const meta: PieceMeta = {
  title: 'Spirit slope',
  summary: 'Lay a spirit level between two points of a line, and its bubble drifts uphill until it reads the average change per week.',
  play: 'drag',
  mood: 'quiet',
  tags: ['chart', 'trend', 'slope', 'rate', 'measure'],
  height: 390,
};

const subscribers = [320, 334, 361, 352, 398, 441, 436, 489, 532, 548, 540, 527, 505, 512].map((value, i) => ({ name: `W${i + 1}`, value }));

export default function Demo() {
  return (
    <div style={{ width: '100%', maxWidth: 520 }}>
      <SpiritSlope label="Members of the repair club by week" data={subscribers} unit="members" />
    </div>
  );
}
