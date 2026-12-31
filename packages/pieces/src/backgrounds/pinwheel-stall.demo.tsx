import type { PieceMeta } from '../kit/meta.ts';
import { PinwheelStall } from './pinwheel-stall.tsx';

export const meta: PieceMeta = {
  title: 'Pinwheel stall',
  summary: 'Folded paper pinwheels stand on their shelves, and a sweep of the pointer spins each by how close it passed before they coast down.',
  play: 'pointer',
  mood: 'loud',
  tags: ['background', 'pinwheel', 'wind', 'fairground', 'pointer'],
  controls: { breath: { type: 'range', min: 0.3, max: 2.5, step: 0.1, value: 1 } },
  height: 360,
  bleed: true,
};

export default function Demo({ breath = 1 }: { breath?: number }) {
  return <PinwheelStall breath={breath} style={{ height: 360 }} />;
}
