import type { PieceMeta } from '../kit/meta.ts';
import { CairnNext } from './cairn-next.tsx';

export const meta: PieceMeta = {
  title: 'Cairn next',
  summary: 'Every step you complete sets one more stone on a cairn beside the label, and each one lands with a wobble before it rests.',
  play: 'click',
  mood: 'quiet',
  tags: ['button', 'next', 'steps', 'stones', 'progress'],
  controls: { label: { type: 'text', value: 'Next step' }, steps: { type: 'range', min: 2, max: 7, step: 1, value: 5 } },
  height: 240,
};

export default function Demo({ label = 'Next step', steps = 5 }: { label?: string; steps?: number }) {
  return <CairnNext label={label} steps={steps} defaultStep={2} />;
}
