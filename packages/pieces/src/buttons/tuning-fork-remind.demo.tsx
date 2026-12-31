import type { PieceMeta } from '../kit/meta.ts';
import { TuningForkRemind } from './tuning-fork-remind.tsx';

export const meta: PieceMeta = {
  title: 'Tuning fork remind',
  summary: 'Setting a reminder strikes the fork icon with a small mallet, and its tines blur apart and slowly ring down to stillness.',
  play: 'click',
  mood: 'quiet',
  tags: ['button', 'reminder', 'bell', 'icon', 'sound'],
  controls: { label: { type: 'text', value: 'Remind me' } },
  height: 200,
};

export default function Demo({ label = 'Remind me' }: { label?: string }) {
  return <TuningForkRemind label={label} />;
}
