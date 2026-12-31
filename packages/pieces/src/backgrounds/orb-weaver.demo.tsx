import type { PieceMeta } from '../kit/meta.ts';
import { OrbWeaver } from './orb-weaver.tsx';

export const meta: PieceMeta = {
  title: 'Orb weaver',
  summary: 'A spider spins her web, and where you click the threads snap and curl back until she walks over and spins them again.',
  play: 'click',
  mood: 'loud',
  tags: ['background', 'spider', 'web', 'nature', 'canvas'],
  controls: { pace: { type: 'range', min: 80, max: 600, step: 20, value: 260 } },
  height: 360,
  bleed: true,
};

export default function Demo({ pace = 260 }: { pace?: number }) {
  return <OrbWeaver pace={pace} style={{ height: 360 }} />;
}
