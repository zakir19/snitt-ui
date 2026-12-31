import type { PieceMeta } from '../kit/meta.ts';
import { ReturnClock } from './return-clock.tsx';

export const meta: PieceMeta = {
  title: 'Return clock',
  summary: 'Stepping out flips a shop door card to Back at, and its card hands swing to your return time, which you can turn by hand.',
  play: 'click',
  mood: 'quiet',
  tags: ['status', 'away', 'clock', 'presence', 'sign'],
  controls: { minutes: { type: 'range', min: 5, max: 180, step: 5, value: 45 } },
  height: 400,
};

export default function Demo({ minutes = 45 }: { minutes?: number }) {
  return <ReturnClock who="Maja Lindqvist" minutes={minutes} />;
}
