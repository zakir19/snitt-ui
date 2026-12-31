import type { PieceMeta } from '../kit/meta.ts';
import { KeysInPlace } from './keys-in-place.tsx';

export const meta: PieceMeta = {
  title: 'Keys in place',
  summary: 'Pointing at a shortcut sends its keycaps out of the sentence to their places on a keyboard, with a line from each finger.',
  play: 'hover',
  mood: 'loud',
  tags: ['shortcut', 'keyboard', 'keys', 'help', 'onboarding'],
  height: 360,
};

export default function Demo() {
  return <KeysInPlace keys={['⌘', 'Shift', 'P']} before="Press" after="to search." />;
}
