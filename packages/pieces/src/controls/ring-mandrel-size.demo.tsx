import type { PieceMeta } from '../kit/meta.ts';
import { RingMandrelSize } from './ring-mandrel-size.tsx';

export const meta: PieceMeta = {
  title: 'Ring mandrel size',
  summary: 'The ring slides along a tapered cone to where it fits and flexes once there, carrying its size along with it.',
  play: 'drag',
  mood: 'quiet',
  tags: ['slider', 'ring size', 'jewellery', 'range', 'form'],
  controls: { label: { type: 'text', value: 'Ring size' } },
  height: 300,
};

export default function Demo({ label = 'Ring size' }: { label?: string }) {
  return <RingMandrelSize label={label} />;
}
