import type { PieceMeta } from '../kit/meta.ts';
import { HoseReel } from './hose-reel.tsx';

export const meta: PieceMeta = {
  title: 'Hose reel',
  summary: 'A bar too long for the chart is wound on a reel, one turn per full width, and pulling its nozzle lays it out to be counted.',
  play: 'drag',
  mood: 'loud',
  tags: ['chart', 'bar', 'outlier', 'scale', 'hose'],
  height: 520,
  film: ['pull:60,30:css=.sp-hose-reel-grip', 'wait:700', 'up', 'click:css=.sp-hose-reel-grip', 'wait:1600', 'click:css=.sp-hose-reel-grip'],
};

const sold = [
  { name: 'Rain jackets', value: 240 },
  { name: 'Wool socks', value: 1420 },
  { name: 'Hiking boots', value: 170 },
  { name: 'Day packs', value: 130 },
  { name: 'Tents', value: 86 },
];

export default function Demo() {
  // Room for the laid out hose, so the chart does not move while it is pulled.
  return (
    <div style={{ width: '100%', maxWidth: 480, minHeight: 505 }}>
      <HoseReel label="Items sold in November" data={sold} unit="sold" />
    </div>
  );
}
