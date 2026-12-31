import type { PieceMeta } from '../kit/meta.ts';
import { BurrowingMole } from './burrowing-mole.tsx';

export const meta: PieceMeta = {
  title: 'Burrowing mole',
  summary: 'The pointer is a mole under a mown lawn, heaving up a ridge of earth behind it, and where you pause it throws up a hill.',
  play: 'pointer',
  mood: 'loud',
  tags: ['background', 'lawn', 'mole', 'earth', 'pointer'],
  controls: { heal: { type: 'range', min: 3, max: 30, step: 1, value: 9 } },
  height: 360,
  bleed: true,
};

export default function Demo({ heal = 9 }: { heal?: number }) {
  return <BurrowingMole heal={heal} style={{ height: 360 }} />;
}
