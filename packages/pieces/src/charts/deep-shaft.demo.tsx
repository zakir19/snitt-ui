import type { PieceMeta } from '../kit/meta.ts';
import { Scroller } from '../kit/scroller.tsx';
import { DeepShaft } from './deep-shaft.tsx';

export const meta: PieceMeta = {
  title: 'Deep shaft',
  summary: 'Values are depths in one mine shaft at a single scale, and scrolling lowers a cage past the small ones to the largest, screens below.',
  play: 'scroll',
  mood: 'loud',
  tags: ['chart', 'scale', 'compare', 'scroll', 'mine'],
  height: 420,
};

const sold = [
  { name: 'Ice axes', value: 38 },
  { name: 'Four season tents', value: 214 },
  { name: 'Rain shells', value: 640 },
  { name: 'Down jackets', value: 1150 },
  { name: 'Fleece hats', value: 3900 },
  { name: 'Wool socks, pairs', value: 19800 },
];

export default function Demo() {
  return (
    <Scroller label="Units sold in 2026, scroll to go down the shaft" height={380} style={{ maxWidth: 420, paddingInline: 4 }}>
      <DeepShaft label="Units sold in 2026" unit="units" data={sold} aside="Everything else we sell is already above you." />
    </Scroller>
  );
}
