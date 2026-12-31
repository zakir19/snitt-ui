import type { PieceMeta } from '../kit/meta.ts';
import { BowedLimit } from './bowed-limit.tsx';

export const meta: PieceMeta = {
  title: 'Bowed limit',
  summary: 'Limit lines are taut strings, and a live reading that breaks one bows it out by as much as it went over, until you have read it.',
  play: 'loop',
  mood: 'loud',
  tags: ['chart', 'live', 'threshold', 'alert', 'monitoring'],
  height: 350,
};

export default function Demo() {
  return (
    <div style={{ width: '100%', maxWidth: 520 }}>
      <BowedLimit label="Humidity in the Uppsala warehouse, live" />
    </div>
  );
}
