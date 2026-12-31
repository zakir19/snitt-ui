import type { PieceMeta } from '../kit/meta.ts';
import { SunLouvres } from './sun-louvres.tsx';

export const meta: PieceMeta = {
  title: 'Sun louvres',
  summary: 'Upright fins on a building shade against the pointer as if it were the sun, and the turn travels outward fin by fin.',
  play: 'pointer',
  mood: 'quiet',
  tags: ['background', 'architecture', 'facade', 'sun', 'pointer'],
  controls: { slim: { type: 'range', min: 14, max: 40, step: 1, value: 22 } },
  height: 360,
  bleed: true,
};

export default function Demo({ slim = 22 }: { slim?: number }) {
  return <SunLouvres slim={slim} style={{ height: 360 }} />;
}
