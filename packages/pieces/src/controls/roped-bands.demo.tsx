import type { PieceMeta } from '../kit/meta.ts';
import { RopedBands } from './roped-bands.tsx';

export const meta: PieceMeta = {
  title: 'Roped bands',
  summary: 'Level sliders hang on one rope, and pulling one drags its neighbours along by less and less until a pinned band holds.',
  play: 'drag',
  mood: 'loud',
  tags: ['slider', 'equaliser', 'rope', 'climbing', 'levels'],
  controls: { label: { type: 'text', value: 'Shop speakers' } },
  height: 340,
};

const bands = [
  { name: '60', value: 38 },
  { name: '150', value: 56 },
  { name: '400', value: 74 },
  { name: '1k', value: 52 },
  { name: '3k', value: 34 },
  { name: '8k', value: 60 },
];

export default function Demo({ label = 'Shop speakers' }: { label?: string }) {
  return <RopedBands label={label} bands={bands} defaultPinned={['3k']} />;
}
