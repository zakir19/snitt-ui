import type { PieceMeta } from '../kit/meta.ts';
import { NoonShadows } from './noon-shadows.tsx';

export const meta: PieceMeta = {
  title: 'Noon shadows',
  summary: 'Each bar casts last year on the floor as its shadow, and dragging the sun to noon stands the shadows up beside the bars.',
  play: 'drag',
  mood: 'loud',
  tags: ['chart', 'bar', 'compare', 'shadow', 'year'],
  height: 420,
};

const sales = [
  { name: 'Shells', value: 184, previous: 142 },
  { name: 'Fleece', value: 121, previous: 133 },
  { name: 'Boots', value: 96, previous: 58 },
  { name: 'Packs', value: 67, previous: 71 },
  { name: 'Wool', value: 138, previous: 102 },
];

export default function Demo() {
  return (
    <div style={{ width: '100%', maxWidth: 520 }}>
      <NoonShadows label="Sales by department, thousands of euro" data={sales} now="2026" then="2025" />
    </div>
  );
}
