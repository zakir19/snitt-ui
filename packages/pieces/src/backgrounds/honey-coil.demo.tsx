import type { PieceMeta } from '../kit/meta.ts';
import { HoneyCoil } from './honey-coil.tsx';

export const meta: PieceMeta = {
  title: 'Honey coil',
  summary: 'A thread of honey pours where the pointer goes, winds into neat coils as it lands, and the stack slowly melts flat.',
  play: 'pointer',
  mood: 'loud',
  tags: ['background', 'canvas', 'honey', 'liquid', 'pointer'],
  controls: {
    coil: { type: 'range', min: 10, max: 44, step: 2, value: 30 },
    thread: { type: 'range', min: 4, max: 16, step: 1, value: 10 },
  },
  height: 360,
  bleed: true,
};

export default function Demo({ coil = 30, thread = 10 }: { coil?: number; thread?: number }) {
  return <HoneyCoil coil={coil} thread={thread} style={{ height: 360 }} />;
}
