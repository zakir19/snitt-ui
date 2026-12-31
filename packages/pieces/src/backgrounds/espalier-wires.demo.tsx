import type { PieceMeta } from '../kit/meta.ts';
import { EspalierWires } from './espalier-wires.tsx';

export const meta: PieceMeta = {
  title: 'Espalier wires',
  summary: 'A trunk climbs a wall and sends two arms along every wire, then leaves and blossom open from the oldest wood first.',
  play: 'load',
  mood: 'quiet',
  tags: ['background', 'tree', 'grow', 'garden', 'svg'],
  controls: {
    tiers: { type: 'range', min: 2, max: 6, step: 1, value: 4 },
    blossom: { type: 'switch', value: true },
  },
  height: 360,
  bleed: true,
};

export default function Demo({ tiers = 4, blossom = true }: { tiers?: number; blossom?: boolean }) {
  return <EspalierWires key={`${tiers}${blossom}`} tiers={tiers} blossom={blossom} style={{ height: 360 }} />;
}
