import type { PieceMeta } from '../kit/meta.ts';
import { ShearLine } from './shear-line.tsx';

export const meta: PieceMeta = {
  title: 'Shear line',
  summary: 'Letters stand on lock pins at uneven heights until a key slides underneath, sets them all on one line and turns.',
  play: 'load',
  mood: 'loud',
  tags: ['heading', 'lock', 'key', 'reveal', 'unlock'],
  controls: { text: { type: 'text', value: 'Unlocked' } },
  height: 260,
};

export default function Demo({ text = 'Unlocked' }: { text?: string }) {
  return (
    <h2 style={{ fontSize: 56, fontWeight: 750, margin: 0, width: '100%' }}>
      <ShearLine key={text}>{text}</ShearLine>
    </h2>
  );
}
