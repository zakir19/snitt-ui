import type { PieceMeta } from '../kit/meta.ts';
import { VuNeedleButton } from './vu-needle-button.tsx';

export const meta: PieceMeta = {
  title: 'Vu needle button',
  summary: 'The needle on the microphone button swings with your voice, and muting drops a pin across the dial so it lies still.',
  play: 'click',
  mood: 'quiet',
  tags: ['button', 'mute', 'microphone', 'meter', 'audio'],
  controls: { label: { type: 'text', value: 'Mute microphone' } },
  height: 240,
};

export default function Demo({ label = 'Mute microphone' }: { label?: string }) {
  return <VuNeedleButton label={label} />;
}
