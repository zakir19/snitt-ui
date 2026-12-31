import type { PieceMeta } from '../kit/meta.ts';
import { ThumbwornFile } from './thumbworn-file.tsx';

export const meta: PieceMeta = {
  title: 'Thumbworn file',
  summary: 'Every time a file is opened its corner curls further back and another thumb print greys the paper beside it.',
  play: 'click',
  times: 3,
  mood: 'quiet',
  tags: ['files', 'usage', 'popularity', 'paper', 'documents'],
  height: 260,
};

const files = [
  { name: 'Size chart', opens: 3 },
  { name: 'Price list', opens: 46 },
  { name: 'Old terms', opens: 0 },
];

export default function Demo() {
  return <ThumbwornFile files={files} />;
}
