import type { PieceMeta } from '../kit/meta.ts';
import { InkArrives } from './ink-arrives.tsx';

export const meta: PieceMeta = {
  title: 'Ink arrives',
  summary: 'The forecast is printed as a coarse screen that thins further ahead, and each day that happens floods its dots into solid ink.',
  play: 'loop',
  mood: 'quiet',
  tags: ['chart', 'forecast', 'columns', 'halftone', 'live'],
  height: 340,
};

const actual = [62, 71, 66, 84, 93, 58, 49, 68, 77, 74, 91, 104, 63, 55, 72, 85, 80, 96, 109, 67, 59, 74, 88, 79, 97, 112, 70, 61];
const miss = [3, -6, 5, -4, 7, 4, -5, -9, 6, -3, 8, -11, 5, 4, -7, -5, 9, -6, 4, 8, -4, 6, -8, 3, -5, -9, 6, -4];
const days = actual.map((value, index) => ({ name: `${index + 1} Jun`, actual: value, forecast: value + (miss[index] ?? 0) }));

export default function Demo() {
  return (
    <div style={{ width: '100%', maxWidth: 520 }}>
      <InkArrives label="Orders per day, forecast and actual, June" data={days} unit="orders" />
    </div>
  );
}
