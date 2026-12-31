import type { PieceMeta } from '../kit/meta.ts';
import { OverwriteHand } from './overwrite-hand.tsx';

export const meta: PieceMeta = {
  title: 'Overwrite hand',
  summary: 'A clock hand goes round a 24 hour face and writes today’s bars over the outlines of yesterday’s as it passes.',
  play: 'loop',
  mood: 'quiet',
  tags: ['chart', 'radial', 'hours', 'clock', 'compare'],
  height: 400,
};

const yesterday = [6, 4, 3, 2, 3, 5, 11, 22, 31, 36, 38, 49, 57, 46, 37, 34, 39, 47, 58, 66, 61, 44, 27, 14];
const today = [8, 5, 2, 2, 4, 7, 16, 29, 44, 41, 35, 56, 72, 60, 42, 31, 33, 55, 70, 79, 64, 38, 24, 12];

export default function Demo() {
  return (
    <div style={{ width: '100%', maxWidth: 400 }}>
      <OverwriteHand label="Orders per hour, today and yesterday" today={today} yesterday={yesterday} unit="orders" />
    </div>
  );
}
