import type { PieceMeta } from '../kit/meta.ts';
import { LoomShuttle } from './loom-shuttle.tsx';

export const meta: PieceMeta = {
  title: 'Loom shuttle',
  summary: 'A shuttle runs to and fro and leaves a row of cloth behind each time, until the piece is full and starts again.',
  play: 'loop',
  mood: 'quiet',
  tags: ['loader', 'spinner', 'weaving', 'textile', 'progress'],
  height: 200,
};

export default function Demo() {
  return <LoomShuttle label="Making your label" />;
}
