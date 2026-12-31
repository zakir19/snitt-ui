import type { PieceMeta } from '../kit/meta.ts';
import { TopplingPile } from './toppling-pile.tsx';

export const meta: PieceMeta = {
  title: 'Toppling pile',
  summary: 'Grains fall on one spot, a cell holding four topples onto its neighbours, and a symmetrical lace avalanches outward.',
  play: 'loop',
  mood: 'loud',
  tags: ['background', 'sandpile', 'fractal', 'mathematics', 'canvas'],
  controls: {
    grain: { type: 'range', min: 2, max: 8, step: 1, value: 4 },
    grow: { type: 'range', min: 6, max: 30, step: 1, value: 14 },
  },
  height: 360,
  bleed: true,
};

export default function Demo({ grain = 4, grow = 14 }: { grain?: number; grow?: number }) {
  return <TopplingPile grain={grain} grow={grow} style={{ height: 360 }} />;
}
