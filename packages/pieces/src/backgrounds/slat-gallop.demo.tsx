import type { PieceMeta } from '../kit/meta.ts';
import { SlatGallop } from './slat-gallop.tsx';

export const meta: PieceMeta = {
  title: 'Slat gallop',
  summary: 'A drum of thin black slats is spun round a strip of still drawings, and as the slits sweep past, the horses start to gallop.',
  play: 'loop',
  mood: 'loud',
  tags: ['background', 'zoetrope', 'horse', 'animation toy', 'loop'],
  controls: {
    spin: { type: 'range', min: 0.05, max: 0.4, step: 0.01, value: 0.16 },
    run: { type: 'range', min: 4, max: 20, step: 1, value: 9 },
  },
  height: 360,
  bleed: true,
};

export default function Demo({ spin = 0.16, run = 9 }: { spin?: number; run?: number }) {
  return <SlatGallop spin={spin} run={run} style={{ height: 360 }} />;
}
