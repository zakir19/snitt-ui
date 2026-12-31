import type { PieceMeta } from '../kit/meta.ts';
import { DyeTrace } from './dye-trace.tsx';

export const meta: PieceMeta = {
  title: 'Dye trace',
  summary: 'Point at a source of a flow chart and dye runs downstream, filling only the share of each ribbon that came from there.',
  play: 'hover',
  mood: 'loud',
  tags: ['chart', 'sankey', 'flow', 'share', 'trace'],
  height: 440,
  film: ['hover:Trace Search', 'wait:1400', 'hover:Trace Partners'],
};

const table: readonly [string, readonly number[]][] = [
  ['Newsletter', [150, 90, 50, 60, 30, 40]],
  ['Search', [190, 330, 90, 210, 60, 140]],
  ['In store', [120, 60, 130, 50, 90, 50]],
  ['Partners', [30, 90, 20, 70, 40, 130]],
];
const looked = ['Jackets', 'Boots', 'Packs'];
const routes = table.flatMap(([source, counts]) =>
  counts.map((value, index) => ({ path: [source, looked[index >> 1] ?? '', index % 2 ? 'Left' : 'Bought'] as [string, string, string], value })),
);

export default function Demo() {
  return (
    <div style={{ width: '100%', maxWidth: 520 }}>
      <DyeTrace label="Where December orders came from" routes={routes} unit="visits" />
    </div>
  );
}
