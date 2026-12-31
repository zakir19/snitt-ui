import type { PieceMeta } from '../kit/meta.ts';
import { PantographPair } from './pantograph-pair.tsx';

export const meta: PieceMeta = {
  title: 'Pantograph pair',
  summary: 'A jointed linkage joins width and height, so changing one pushes the other in proportion until you pull the pin.',
  play: 'drag',
  mood: 'quiet',
  tags: ['number', 'ratio', 'resize', 'drafting', 'linkage'],
  controls: { unit: { type: 'choice', options: ['cm', 'mm', 'in'], value: 'cm' } },
  height: 380,
};

export default function Demo({ unit = 'cm' }: { unit?: string }) {
  return <PantographPair unit={unit} />;
}
