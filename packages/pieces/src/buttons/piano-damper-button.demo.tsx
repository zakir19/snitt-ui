import type { PieceMeta } from '../kit/meta.ts';
import { PianoDamperButton } from './piano-damper-button.tsx';

export const meta: PieceMeta = {
  title: 'Piano damper button',
  summary: 'Holding the button lifts a felt damper off the string under the label so it rings, and letting go stills it at once.',
  play: 'press',
  mood: 'quiet',
  tags: ['button', 'press', 'piano', 'string', 'hold'],
  controls: { label: { type: 'text', value: 'Book a fitting' } },
  height: 200,
};

export default function Demo({ label = 'Book a fitting' }: { label?: string }) {
  return <PianoDamperButton>{label}</PianoDamperButton>;
}
