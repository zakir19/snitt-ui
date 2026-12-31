import type { PieceMeta } from '../kit/meta.ts';
import { TableSettingStepper } from './table-setting-stepper.tsx';

export const meta: PieceMeta = {
  title: 'Table setting stepper',
  summary: 'Adding a guest pulls another chair up to a table seen from above, and the table draws out to make room for it.',
  play: 'click',
  times: 3,
  mood: 'quiet',
  tags: ['stepper', 'guests', 'table', 'chairs', 'booking'],
  controls: { label: { type: 'text', value: 'Guests' } },
  height: 330,
};

export default function Demo({ label = 'Guests' }: { label?: string }) {
  return <TableSettingStepper label={label} defaultValue={3} />;
}
