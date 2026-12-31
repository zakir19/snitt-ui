import type { PieceMeta } from '../kit/meta.ts';
import { ShyAnemones } from './shy-anemones.tsx';

export const meta: PieceMeta = {
  title: 'Shy anemones',
  summary: 'Anemones wave in a rock pool, and one you brush snaps its arms inside itself, then opens again slowly, one arm at a time.',
  play: 'pointer',
  mood: 'loud',
  tags: ['background', 'sea', 'anemone', 'tide pool', 'pointer'],
  controls: { arms: { type: 'range', min: 14, max: 32, step: 1, value: 22 } },
  height: 360,
  bleed: true,
};

export default function Demo({ arms = 22 }: { arms?: number }) {
  return <ShyAnemones arms={arms} style={{ height: 360 }} />;
}
