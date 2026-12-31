import type { PieceMeta } from '../kit/meta.ts';
import { noise } from '../kit/random.ts';
import { CobwebGap } from './cobweb-gap.tsx';

export const meta: PieceMeta = {
  title: 'Cobweb gap',
  summary: 'A live line whose data stops ends in a dot, a spider spins a web across the empty minutes, and new data tears straight through it.',
  play: 'loop',
  mood: 'loud',
  tags: ['chart', 'live', 'missing data', 'stale', 'cobweb'],
  height: 390,
};

const orders = (minute: number): number => 190 + (noise(minute / 6, 2) - 0.5) * 180 + (noise(minute / 1.7, 7) - 0.5) * 60;

export default function Demo() {
  return (
    <div style={{ width: '100%', maxWidth: 540 }}>
      <CobwebGap label="Orders an hour, last 30 minutes" value={orders} max={400} unit="orders an hour" />
    </div>
  );
}
