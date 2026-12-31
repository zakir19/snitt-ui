import type { PieceMeta } from '../kit/meta.ts';
import { BarrierGrid } from './barrier-grid.tsx';

export const meta: PieceMeta = {
  title: 'Barrier grid',
  summary: 'A sheet of thin dark slats is pushed across a jumbled print, and wherever it lies the gulls start to fly.',
  play: 'loop',
  mood: 'loud',
  tags: ['illusion', 'animation', 'stripes', 'toy', 'gulls'],
  controls: {
    beat: { type: 'range', min: 0.3, max: 2, step: 0.02, value: 0.6 },
    slats: { type: 'switch', value: true },
  },
  height: 320,
};

export default function Demo({ beat = 0.6, slats = true }: { beat?: number; slats?: boolean }) {
  return <BarrierGrid beat={beat} slats={slats} />;
}
