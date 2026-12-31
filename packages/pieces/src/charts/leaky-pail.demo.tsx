import type { PieceMeta } from '../kit/meta.ts';
import { LeakyPail } from './leaky-pail.tsx';

export const meta: PieceMeta = {
  title: 'Leaky pail',
  summary: 'Customers drip into a pail and leave through labelled holes, and plugging one lifts the water to where it would have stood.',
  play: 'click',
  mood: 'loud',
  tags: ['chart', 'funnel', 'churn', 'water', 'what if'],
  height: 440,
};

const leaks = [
  { name: 'Shipping cost', lost: 310 },
  { name: 'Unsure of size', lost: 190 },
  { name: 'Card declined', lost: 120 },
];

export default function Demo() {
  return <LeakyPail label="Checkouts in May: where customers left" start={1000} leaks={leaks} />;
}
