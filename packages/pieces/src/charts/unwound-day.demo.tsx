import type { PieceMeta } from '../kit/meta.ts';
import { UnwoundDay } from './unwound-day.tsx';

export const meta: PieceMeta = {
  title: 'Unwound day',
  summary: 'Pull the midnight end of a 24 hour dial and it unrolls into a straight axis, so daily rhythm turns into exact comparison.',
  play: 'drag',
  mood: 'loud',
  tags: ['chart', 'radial', 'hours', 'clock', 'bar'],
  height: 400,
};

const orders = [6, 3, 2, 1, 2, 5, 14, 31, 48, 37, 33, 41, 62, 55, 36, 32, 38, 46, 58, 71, 84, 66, 39, 17];

export default function Demo() {
  return (
    <div style={{ width: '100%', maxWidth: 520 }}>
      <UnwoundDay label="Web shop orders by hour of the day" data={orders} unit="orders" />
    </div>
  );
}
