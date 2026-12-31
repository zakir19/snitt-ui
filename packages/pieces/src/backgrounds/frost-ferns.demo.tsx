import type { PieceMeta } from '../kit/meta.ts';
import { FrostFerns } from './frost-ferns.tsx';

export const meta: PieceMeta = {
  title: 'Frost ferns',
  summary: 'Feathered frost creeps in over a window, your pointer melts a clear round hole, and the crystals close it again from the rim.',
  play: 'pointer',
  mood: 'loud',
  tags: ['background', 'frost', 'winter', 'window', 'pointer'],
  controls: {
    radius: { type: 'range', min: 0.08, max: 0.35, step: 0.01, value: 0.19 },
    refreeze: { type: 'range', min: 2, max: 14, step: 1, value: 5 },
  },
  height: 360,
  bleed: true,
};

export default function Demo({ radius = 0.19, refreeze = 5 }: { radius?: number; refreeze?: number }) {
  return <FrostFerns radius={radius} refreeze={refreeze} style={{ height: 360 }} />;
}
