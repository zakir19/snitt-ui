import type { PieceMeta } from '../kit/meta.ts';
import { LeaningShelf } from './leaning-shelf.tsx';

export const meta: PieceMeta = {
  title: 'Leaning shelf',
  summary: 'Pull a book out of the row and its neighbours lean into the gap, then carry it along and they stand up and part for it.',
  play: 'drag',
  mood: 'loud',
  tags: ['reorder', 'sort', 'list', 'books', 'drag'],
  controls: { label: { type: 'text', value: 'Order of the catalogues' } },
  height: 380,
};

export default function Demo({ label = 'Order of the catalogues' }: { label?: string }) {
  return <LeaningShelf label={label} items={['Shells', 'Fleece', 'Boots', 'Wool base', 'Packs', 'Repairs']} />;
}
