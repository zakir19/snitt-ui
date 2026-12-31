import type { PieceMeta } from '../kit/meta.ts';
import { ChalkLineButton } from './chalk-line-button.tsx';

export const meta: PieceMeta = {
  title: 'Chalk line button',
  summary: 'Holding the button pulls a taut string up in the middle, and letting go snaps it down to leave a chalk line with a puff of dust.',
  play: 'press',
  mood: 'quiet',
  tags: ['button', 'press', 'chalk', 'string', 'building'],
  controls: { label: { type: 'text', value: 'Mark as measured' } },
  height: 220,
};

export default function Demo({ label = 'Mark as measured' }: { label?: string }) {
  return <ChalkLineButton>{label}</ChalkLineButton>;
}
