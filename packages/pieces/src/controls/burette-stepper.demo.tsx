import type { PieceMeta } from '../kit/meta.ts';
import { BuretteStepper } from './burette-stepper.tsx';

export const meta: PieceMeta = {
  title: 'Burette stepper',
  summary: 'Hold the tap of a burette and drag it further open, and single drips turn into a steady thread that counts up the amount.',
  play: 'drag',
  mood: 'loud',
  tags: ['stepper', 'number', 'drip', 'laboratory', 'hold'],
  controls: { label: { type: 'text', value: 'Proofing wash' } },
  height: 320,
};

export default function Demo({ label = 'Proofing wash' }: { label?: string }) {
  return <BuretteStepper label={label} />;
}
