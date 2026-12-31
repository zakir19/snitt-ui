import type { PieceMeta } from '../kit/meta.ts';
import { BrushedVelvet } from './brushed-velvet.tsx';

export const meta: PieceMeta = {
  title: 'Brushed velvet',
  summary: 'Stroking the cloth lays its pile the way your hand moved, so the path reads lighter or darker until the nap stands up.',
  play: 'pointer',
  mood: 'quiet',
  tags: ['background', 'shader', 'velvet', 'textile', 'pointer'],
  controls: {
    color: { type: 'color', value: '#2448b8' },
    hand: { type: 'range', min: 0.04, max: 0.16, step: 0.005, value: 0.085 },
    recover: { type: 'range', min: 2, max: 20, step: 1, value: 7 },
  },
  height: 360,
  bleed: true,
};

export default function Demo({ color, hand = 0.085, recover = 7 }: { color?: string; hand?: number; recover?: number }) {
  return <BrushedVelvet color={color} hand={hand} recover={recover} style={{ height: 360 }} />;
}
