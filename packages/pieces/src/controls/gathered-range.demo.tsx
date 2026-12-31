import type { PieceMeta } from '../kit/meta.ts';
import { GatheredRange } from './gathered-range.tsx';

export const meta: PieceMeta = {
  title: 'Gathered range',
  summary: 'Two cord locks slide along the drawstring of a curtain, so what lies outside the chosen span is pushed into deep folds.',
  play: 'drag',
  mood: 'loud',
  tags: ['range', 'slider', 'filter', 'curtain', 'pleats'],
  controls: { label: { type: 'text', value: 'Price' } },
  height: 260,
};

export default function Demo({ label = 'Price' }: { label?: string }) {
  return <GatheredRange label={label} min={0} max={400} defaultValue={[90, 290]} format={(value) => `€${value}`} />;
}
