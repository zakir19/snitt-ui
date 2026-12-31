import type { PieceMeta } from '../kit/meta.ts';
import { noise } from '../kit/random.ts';
import { QueueRoll } from './queue-roll.tsx';

export const meta: PieceMeta = {
  title: 'Queue roll',
  summary: 'A dispenser feeds a roll of tickets as high as the number waiting, and the oldest ticket tears off at the far end.',
  play: 'loop',
  mood: 'quiet',
  tags: ['chart', 'live', 'queue', 'waiting', 'ticket'],
  height: 360,
};

// People waiting at the repair desk, minute by minute.
const waiting = (minute: number) => Math.round(3 + noise(minute / 6, 3) * 17 + noise(minute / 2, 8) * 5);

export default function Demo() {
  return (
    <div style={{ width: '100%', maxWidth: 480 }}>
      <QueueRoll label="People waiting at the repair desk" waiting={waiting} now={48} />
    </div>
  );
}
