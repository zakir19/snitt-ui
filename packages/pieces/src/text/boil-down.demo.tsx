import type { PieceMeta } from '../kit/meta.ts';
import { BoilDown, type Part } from './boil-down.tsx';

export const meta: PieceMeta = {
  title: 'Boil down',
  summary: 'Turn up the heat and the filler words rise and evaporate while the rest close ranks into the short version.',
  play: 'drag',
  mood: 'quiet',
  tags: ['edit', 'summary', 'slider', 'words', 'shorten'],
  height: 380,
};

const parts: Part[] = [
  ['We are very happy to let you know that', 2],
  'your',
  ['freshly repaired', 3],
  'jacket',
  ['is now finally on its way back home to you and', 1],
  'should',
  ['really', 1],
  'arrive',
  ['with you', 2],
  'on Friday.',
];

export default function Demo() {
  return <BoilDown parts={parts} style={{ fontSize: 'clamp(19px, 5.6vw, 24px)', fontWeight: 600, width: '100%', maxWidth: 420 }} />;
}
