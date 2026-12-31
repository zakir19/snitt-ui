import type { PieceMeta } from '../kit/meta.ts';
import { WaxSealSubmit } from './wax-seal-submit.tsx';

export const meta: PieceMeta = {
  title: 'Wax seal submit',
  summary: 'Holding sinks a seal into soft wax that squeezes out in an uneven rim, and the seal lifts to leave your mark set.',
  play: 'press',
  mood: 'loud',
  tags: ['button', 'hold', 'submit', 'seal', 'letter'],
  controls: { label: { type: 'text', value: 'Sign the order' }, duration: { type: 'range', min: 500, max: 2500, step: 100, value: 1000 } },
  height: 220,
};

export default function Demo({ label = 'Sign the order', duration = 1000 }: { label?: string; duration?: number }) {
  return <WaxSealSubmit duration={duration}>{label}</WaxSealSubmit>;
}
