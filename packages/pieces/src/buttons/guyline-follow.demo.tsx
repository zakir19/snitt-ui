import type { PieceMeta } from '../kit/meta.ts';
import { GuylineFollow } from './guyline-follow.tsx';

export const meta: PieceMeta = {
  title: 'Guyline follow',
  summary: 'A slack cord sags under the label until you press, when its runner slides down and pulls it straight with a twang.',
  play: 'click',
  mood: 'quiet',
  tags: ['button', 'follow', 'toggle', 'rope', 'camping'],
  controls: { label: { type: 'text', value: 'Follow Maja' } },
  height: 200,
};

export default function Demo({ label = 'Follow Maja' }: { label?: string }) {
  return <GuylineFollow label={label} />;
}
