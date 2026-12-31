import type { PieceMeta } from '../kit/meta.ts';
import { CheckoutDividerGroups } from './checkout-divider-groups.tsx';

export const meta: PieceMeta = {
  title: 'Checkout divider groups',
  summary: 'Lay a checkout divider between two rows of a queue and everything behind it backs up a space to become the next order.',
  play: 'drag',
  mood: 'quiet',
  tags: ['list', 'divider', 'split', 'drag', 'groups'],
  height: 440,
};

const queue = [
  { name: 'Storm shell jacket', price: 289 },
  { name: 'Wool liners', price: 25 },
  { name: 'Fell trousers', price: 149 },
  { name: 'Trail socks, three pairs', price: 32 },
  { name: 'Headlamp', price: 59 },
];

export default function Demo() {
  return <CheckoutDividerGroups items={queue} />;
}
