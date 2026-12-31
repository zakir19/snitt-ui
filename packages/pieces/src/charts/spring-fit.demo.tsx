import type { PieceMeta } from '../kit/meta.ts';
import { SpringFit } from './spring-fit.tsx';

export const meta: PieceMeta = {
  title: 'Spring fit',
  summary: 'Every point pulls a rigid rod with a coil spring, and unhooking one sets the rod swinging until it settles on the new best fit.',
  play: 'click',
  mood: 'loud',
  tags: ['chart', 'scatter', 'regression', 'spring', 'physics'],
  height: 400,
};

const weeks = [
  { name: 'week 40', x: 2, y: 18 },
  { name: 'week 41', x: 5, y: 24 },
  { name: 'week 42', x: 8, y: 33 },
  { name: 'week 43', x: 11, y: 31 },
  { name: 'week 44', x: 15, y: 46 },
  { name: 'week 45', x: 18, y: 52 },
  { name: 'week 46', x: 22, y: 55 },
  { name: 'sale week', x: 4, y: 88 },
  { name: 'week 48', x: 26, y: 69 },
];

export default function Demo() {
  return (
    <div style={{ width: '100%', maxWidth: 520 }}>
      <SpringFit label="Boots sold by centimetres of snow, per week" data={weeks} names={['cm snow', 'boots']} outlier={7} />
    </div>
  );
}
