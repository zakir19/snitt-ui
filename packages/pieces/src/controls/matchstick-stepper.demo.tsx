import type { PieceMeta } from '../kit/meta.ts';
import { MatchstickStepper } from './matchstick-stepper.tsx';

export const meta: PieceMeta = {
  title: 'Matchstick stepper',
  summary: 'The number is laid out in matchsticks, and each step slides and turns only the sticks the next digit needs.',
  play: 'click',
  mood: 'loud',
  tags: ['stepper', 'number', 'quantity', 'matchsticks', 'puzzle'],
  controls: { label: { type: 'text', value: 'Jackets' } },
  height: 240,
};

export default function Demo({ label = 'Jackets' }: { label?: string }) {
  return <MatchstickStepper label={label} defaultValue={18} />;
}
