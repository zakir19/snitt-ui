import type { PieceMeta } from '../kit/meta.ts';
import { RollingDisc } from './rolling-disc.tsx';

export const meta: PieceMeta = {
  title: 'Rolling disc',
  summary: 'Flick a heavy disc on its edge. As it sinks flatter its wobble races faster and faster, and then it stops dead.',
  play: 'click',
  mood: 'loud',
  tags: ['disc', 'spin', 'physics', 'canvas', 'toy'],
  controls: { lasts: { type: 'range', min: 3, max: 14, step: 1, value: 7, label: 'Seconds until it lies still' } },
  height: 320,
};

export default function Demo({ lasts = 7 }: { lasts?: number }) {
  return <RollingDisc lasts={lasts} />;
}
