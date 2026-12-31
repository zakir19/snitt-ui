import type { PieceMeta } from '../kit/meta.ts';
import { SafetyNet } from './safety-net.tsx';

export const meta: PieceMeta = {
  title: 'Safety net',
  summary: 'A deleted row drops into a net under the list, the net sags lower as the undo time runs out, and undo flicks the row back up.',
  play: 'click',
  mood: 'loud',
  tags: ['delete', 'undo', 'list', 'net', 'toast'],
  controls: { seconds: { type: 'range', min: 3, max: 15, step: 1, value: 7 } },
  height: 380,
};

const drafts = [
  { id: 'spring', title: 'Spring lookbook', detail: 'Draft by Maja Lindqvist' },
  { id: 'wax', title: 'How to wax a jacket', detail: 'Draft by Aksel Berg' },
  { id: 'sizes', title: 'New size guide', detail: 'Draft by Noor Haddad' },
];

export default function Demo({ seconds = 7 }: { seconds?: number }) {
  return <SafetyNet items={drafts} seconds={seconds} />;
}
