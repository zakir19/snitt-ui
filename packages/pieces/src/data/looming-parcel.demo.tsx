import type { PieceMeta } from '../kit/meta.ts';
import { LoomingParcel } from './looming-parcel.tsx';

export const meta: PieceMeta = {
  title: 'Looming parcel',
  summary: 'A parcel comes up a road drawn in perspective, a speck at the warehouse and filling your doorstep when it arrives.',
  play: 'click',
  times: 3,
  mood: 'loud',
  tags: ['delivery', 'tracking', 'progress', 'perspective', 'order'],
  height: 360,
};

const stages = [
  { title: 'Packed in Borås', note: 'Monday 07:40' },
  { title: 'On the road', note: 'Passed the Jönköping hub' },
  { title: 'Out for delivery', note: 'Six stops away' },
  { title: 'At your door', note: 'Left on the porch, 14:12' },
];

export default function Demo() {
  return <LoomingParcel stages={stages} order="Order 4817" />;
}
