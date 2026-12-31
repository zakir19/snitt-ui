import type { PieceMeta } from '../kit/meta.ts';
import { DeskEdge } from './desk-edge.tsx';

export const meta: PieceMeta = {
  title: 'Desk edge',
  summary: 'The context window is a desk, and every new file pushes the older ones along until the oldest tips off the far edge.',
  play: 'click',
  times: 3,
  mood: 'quiet',
  tags: ['context', 'tokens', 'agent', 'memory', 'limit'],
  height: 400,
};

const items = [
  { name: 'Brand brief', size: 22 },
  { name: 'Price list', size: 18 },
  { name: 'Rules', size: 11 },
  { name: 'Chat so far', size: 30 },
  { name: 'Invoices', size: 24 },
  { name: 'Size chart', size: 14 },
  { name: 'Order log', size: 28 },
];

export default function Demo() {
  return <DeskEdge items={items} start={4} />;
}
