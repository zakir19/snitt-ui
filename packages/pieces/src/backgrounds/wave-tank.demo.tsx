import type { PieceMeta } from '../kit/meta.ts';
import { WaveTank } from './wave-tank.tsx';

export const meta: PieceMeta = {
  title: 'Wave tank',
  summary: 'A dipper sends rings across a shallow tank, and walls you drag into the water bounce, bend and fan them.',
  play: 'drag',
  mood: 'loud',
  tags: ['background', 'canvas', 'physics', 'waves', 'draw'],
  controls: { wavelength: { type: 'range', min: 20, max: 52, step: 2, value: 30 } },
  height: 360,
  bleed: true,
};

export default function Demo({ wavelength = 30 }: { wavelength?: number }) {
  return <WaveTank key={wavelength} wavelength={wavelength} style={{ height: 360 }} />;
}
