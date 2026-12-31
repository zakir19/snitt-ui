import type { PieceMeta } from '../kit/meta.ts';
import { ThinIceDelete } from './thin-ice-delete.tsx';

export const meta: PieceMeta = {
  title: 'Thin ice delete',
  summary: 'Each press cracks the button further, and the third breaks it so the pieces tip into dark water.',
  play: 'click',
  mood: 'loud',
  tags: ['button', 'delete', 'confirm', 'ice', 'undo'],
  controls: { label: { type: 'text', value: 'Delete draft' }, presses: { type: 'range', min: 1, max: 5, step: 1, value: 3 } },
  height: 200,
};

export default function Demo({ label = 'Delete draft', presses = 3 }: { label?: string; presses?: number }) {
  return <ThinIceDelete presses={presses}>{label}</ThinIceDelete>;
}
