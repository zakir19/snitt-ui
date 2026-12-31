import type { PieceMeta } from '../kit/meta.ts';
import { BrassWeightStepper } from './brass-weight-stepper.tsx';

export const meta: PieceMeta = {
  title: 'Brass weight stepper',
  summary: 'Plus sets another weight on the pan, and the needle of the scale swings past the new count before it steadies.',
  play: 'click',
  times: 3,
  mood: 'quiet',
  tags: ['stepper', 'weight', 'scale', 'needle', 'quantity'],
  controls: { label: { type: 'text', value: 'Parcel weight' } },
  height: 280,
};

export default function Demo({ label = 'Parcel weight' }: { label?: string }) {
  return <BrassWeightStepper label={label} />;
}
