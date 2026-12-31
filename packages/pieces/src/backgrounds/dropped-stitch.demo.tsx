import type { PieceMeta } from '../kit/meta.ts';
import { DroppedStitch } from './dropped-stitch.tsx';

export const meta: PieceMeta = {
  title: 'Dropped stitch',
  summary: 'Click a loop in the knitting and its column runs down into bare rungs, then a hook climbs back up and knits it whole.',
  play: 'click',
  mood: 'quiet',
  tags: ['background', 'knitting', 'textile', 'click', 'wool'],
  controls: { color: { type: 'color', value: '#2f5fd0' } },
  height: 360,
  bleed: true,
};

export default function Demo({ color }: { color?: string }) {
  return <DroppedStitch color={color} style={{ height: 360 }} />;
}
