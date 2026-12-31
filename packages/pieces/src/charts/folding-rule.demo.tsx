import type { PieceMeta } from '../kit/meta.ts';
import { FoldingRule } from './folding-rule.tsx';

export const meta: PieceMeta = {
  title: 'Folding rule',
  summary: 'Stacked bars are jointed like a folding rule, and opening it swings each part round a brass pin until all of them stand on one line.',
  play: 'click',
  mood: 'loud',
  tags: ['chart', 'stacked', 'compare', 'hinge', 'ruler'],
  height: 400,
};

const shops = [
  { name: 'Stockholm', values: [96, 74, 42] },
  { name: 'Göteborg', values: [78, 49, 58] },
  { name: 'Malmö', values: [63, 55, 27] },
] as const;

export default function Demo() {
  return (
    <div style={{ width: '100%', maxWidth: 480 }}>
      <FoldingRule label="Items sold per shop and department in November" parts={['Shells', 'Fleece', 'Boots']} data={shops} />
    </div>
  );
}
