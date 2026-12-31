import type { PieceMeta } from '../kit/meta.ts';
import { CatsPaws } from './cats-paws.tsx';

export const meta: PieceMeta = {
  title: 'Cats paws',
  summary: 'Gusts touch flat water as dark ruffled fans that race across and die, and a small dinghy leans when one reaches it.',
  play: 'loop',
  mood: 'quiet',
  tags: ['background', 'water', 'wind', 'sailing', 'boat'],
  controls: {
    every: { type: 'range', min: 1, max: 5, step: 0.2, value: 2.2 },
    speed: { type: 'range', min: 0, max: 2, step: 0.1, value: 1 },
  },
  height: 360,
  bleed: true,
};

export default function Demo({ every = 2.2, speed = 1 }: { every?: number; speed?: number }) {
  return <CatsPaws every={every} speed={speed} style={{ height: 360 }} />;
}
