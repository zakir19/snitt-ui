import type { PieceMeta } from '../kit/meta.ts';
import { BarrierGridButton } from './barrier-grid-button.tsx';

export const meta: PieceMeta = {
  title: 'Barrier grid button',
  summary: 'Arrows hidden in fine stripes start walking when a striped shutter slides across them as you point, and freeze when you stop.',
  play: 'hover',
  mood: 'loud',
  tags: ['button', 'hover', 'optical', 'illusion', 'arrow'],
  controls: { label: { type: 'text', value: 'Track parcel' } },
  height: 200,
};

export default function Demo({ label = 'Track parcel' }: { label?: string }) {
  return <BarrierGridButton>{label}</BarrierGridButton>;
}
