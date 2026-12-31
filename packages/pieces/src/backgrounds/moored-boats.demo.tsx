import type { PieceMeta } from '../kit/meta.ts';
import { MooredBoats } from './moored-boats.tsx';

export const meta: PieceMeta = {
  title: 'Moored boats',
  summary: 'Boats seen from above swing on their moorings, and when the tide turns each comes round to the new current in turn.',
  play: 'loop',
  mood: 'quiet',
  tags: ['background', 'harbour', 'boats', 'tide', 'water'],
  controls: { tide: { type: 'range', min: 6, max: 30, step: 1, value: 12 } },
  height: 360,
  bleed: true,
};

export default function Demo({ tide = 12 }: { tide?: number }) {
  return <MooredBoats tide={tide} style={{ height: 360 }} />;
}
