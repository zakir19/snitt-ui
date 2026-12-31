import type { PieceMeta } from '../kit/meta.ts';
import { noise } from '../kit/random.ts';
import { PlanedAverage } from './planed-average.tsx';

export const meta: PieceMeta = {
  title: 'Planed average',
  summary: 'A carpenter’s plane passes along a jagged line and curls off each spike as a shaving as long as that day stood out, leaving the average.',
  play: 'click',
  mood: 'loud',
  tags: ['chart', 'average', 'smoothing', 'noise', 'wood'],
  height: 430,
};

const days = Array.from({ length: 24 }, (_, index) => {
  const spike = index % 7 === 4 ? 70 : index === 11 ? 110 : index === 17 ? -75 : 0;
  return { name: `${index + 1} Dec`, value: Math.round(170 + index * 4 + (noise(index * 0.9, 6) - 0.5) * 120 + spike) };
});

export default function Demo() {
  return (
    <div style={{ width: '100%', maxWidth: 560 }}>
      <PlanedAverage label="Orders per day, 1 to 24 December" data={days} unit="orders" />
    </div>
  );
}
