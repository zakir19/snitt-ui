import type { PieceMeta } from '../kit/meta.ts';
import { createRandom } from '../kit/random.ts';
import { WireBirds } from './wire-birds.tsx';

export const meta: PieceMeta = {
  title: 'Wire birds',
  summary: 'Messages land as birds on a wire of days, and pointing at a stretch makes them hop into rows by kind and count off.',
  play: 'pointer',
  mood: 'loud',
  tags: ['chart', 'events', 'timeline', 'count', 'birds'],
  height: 420,
};

const chance = createRandom(31);
const busy = [2, 3, 2, 5, 4, 1, 2, 6, 3, 2];
const days = busy.map((count, index) => ({
  name: `${index + 11} Dec`,
  events: Array.from({ length: count }, () => (chance() < 0.45 ? 0 : chance() < 0.55 ? 1 : 2)),
}));

export default function Demo() {
  return (
    <div style={{ width: '100%', maxWidth: 520 }}>
      <WireBirds label="Customer messages by day, 11 to 20 December" kinds={['Returns', 'Repairs', 'Questions']} days={days} />
    </div>
  );
}
