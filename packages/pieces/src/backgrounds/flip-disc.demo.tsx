import type { PieceMeta } from '../kit/meta.ts';
import { FlipDisc } from './flip-disc.tsx';

export const meta: PieceMeta = {
  title: 'Flip disc',
  summary: 'Drag across a wall of two-sided discs and each one you pass clacks over and wobbles, so your stroke stays written until swept.',
  play: 'drag',
  mood: 'loud',
  tags: ['background', 'flip dot', 'signage', 'draw', 'canvas'],
  controls: { text: { type: 'text', value: 'HEJ' } },
  height: 360,
  bleed: true,
};

export default function Demo({ text = 'HEJ' }: { text?: string }) {
  return <FlipDisc text={text} style={{ height: 360 }} />;
}
