import type { PieceMeta } from '../kit/meta.ts';
import { FaultStep } from './fault-step.tsx';

export const meta: PieceMeta = {
  title: 'Fault step',
  summary: 'The chart cracks at the date of a change and the halves slip until their averages meet, so the step between them is the effect.',
  play: 'click',
  mood: 'loud',
  tags: ['chart', 'before after', 'change', 'average', 'geology'],
  height: 420,
};

const orders = [182, 196, 171, 189, 204, 178, 193, 186, 208, 190, 181, 199, 238, 251, 229, 262, 244, 257, 233, 266, 248, 259, 241, 270].map((value, i) => ({ name: `${i + 1} Nov`, value }));

export default function Demo() {
  return (
    <div style={{ width: '100%', maxWidth: 520 }}>
      <FaultStep label="Orders per day in November, around the new checkout" data={orders} change={12} unit="orders" event="new checkout" />
    </div>
  );
}
