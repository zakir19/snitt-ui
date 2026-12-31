import type { PieceMeta } from '../kit/meta.ts';
import { StressFringes } from './stress-fringes.tsx';

export const meta: PieceMeta = {
  title: 'Stress fringes',
  summary: 'Press a clear sheet between polarisers, and nested bands of colour crowd around your finger and the three pins that hold it.',
  play: 'press',
  mood: 'loud',
  tags: ['background', 'optics', 'physics', 'press', 'colour'],
  controls: {
    force: { type: 'range', min: 0.4, max: 2, step: 0.1, value: 1 },
    grip: { type: 'range', min: 0, max: 0.6, step: 0.02, value: 0.14 },
  },
  height: 360,
  bleed: true,
};

export default function Demo({ force = 1, grip = 0.14 }: { force?: number; grip?: number }) {
  return <StressFringes force={force} grip={grip} style={{ height: 360 }} />;
}
