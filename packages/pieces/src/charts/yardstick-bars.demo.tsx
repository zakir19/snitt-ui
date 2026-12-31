import type { PieceMeta } from '../kit/meta.ts';
import { YardstickBars } from './yardstick-bars.tsx';

export const meta: PieceMeta = {
  title: 'Yardstick bars',
  summary: 'Pick a bar and a copy of it walks end over end along every other bar, so each one reads as so many of the chosen one.',
  play: 'click',
  mood: 'quiet',
  tags: ['chart', 'bar', 'ratio', 'measure', 'compare'],
  height: 440,
};

const sold = [
  { name: 'Fleece jackets', value: 640 },
  { name: 'Wool socks', value: 2310 },
  { name: 'Rain jackets', value: 1240 },
  { name: 'Hiking boots', value: 480 },
  { name: 'Day packs', value: 910 },
];

export default function Demo() {
  return (
    <div style={{ width: '100%', maxWidth: 480 }}>
      <YardstickBars label="Items sold in November" data={sold} unit="sold" />
    </div>
  );
}
