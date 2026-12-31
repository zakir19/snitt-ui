import type { PieceMeta } from '../kit/meta.ts';
import { DryingShore } from './drying-shore.tsx';

export const meta: PieceMeta = {
  title: 'Drying shore',
  summary: 'Waves run up a beach and pull back, leaving the sand dark and glossy, and it dries in patches from the highest reach down.',
  play: 'loop',
  mood: 'quiet',
  tags: ['background', 'shader', 'sea', 'waves', 'sand'],
  controls: {
    reach: { type: 'range', min: 0.3, max: 0.8, step: 0.02, value: 0.62 },
    period: { type: 'range', min: 2.5, max: 9, step: 0.1, value: 4.2 },
    speed: { type: 'range', min: 0, max: 3, step: 0.1, value: 1 },
  },
  height: 360,
  bleed: true,
};

export default function Demo({ reach = 0.62, period = 4.2, speed = 1 }: { reach?: number; period?: number; speed?: number }) {
  return <DryingShore reach={reach} period={period} speed={speed} style={{ height: 360 }} />;
}
