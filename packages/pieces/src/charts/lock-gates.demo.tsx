import type { PieceMeta } from '../kit/meta.ts';
import { LockGates } from './lock-gates.tsx';

export const meta: PieceMeta = {
  title: 'Lock gates',
  summary: 'Each month is a canal chamber filled to its value, and opening a gate lets two levels run together and settle at their true average.',
  play: 'click',
  mood: 'loud',
  tags: ['chart', 'bar', 'average', 'water', 'compare'],
  height: 380,
};

const orders = [
  { name: 'Jul', value: 214 },
  { name: 'Aug', value: 468 },
  { name: 'Sep', value: 352 },
  { name: 'Oct', value: 540 },
  { name: 'Nov', value: 610 },
  { name: 'Dec', value: 396 },
];

export default function Demo() {
  return (
    <div style={{ width: '100%', maxWidth: 520 }}>
      <LockGates label="Orders per month, July to December" data={orders} unit="orders" />
    </div>
  );
}
