import type { PieceMeta } from '../kit/meta.ts';
import { BubbleMerge } from './bubble-merge.tsx';

export const meta: PieceMeta = {
  title: 'Bubble merge',
  summary: 'Close a folder and its unread badges drift up like soap bubbles, share a flat wall for a moment and become one with the total.',
  play: 'click',
  mood: 'quiet',
  tags: ['badge', 'folder', 'unread', 'count', 'bubbles'],
  height: 280,
};

const inbox = [
  { name: 'Orders', unread: 3 },
  { name: 'Returns and repairs', unread: 5 },
  { name: 'Wholesale', unread: 2 },
];

export default function Demo() {
  return <BubbleMerge name="Customer mail" items={inbox} />;
}
