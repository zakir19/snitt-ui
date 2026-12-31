import type { PieceMeta } from '../kit/meta.ts';
import { CaddisBorder } from './caddis-border.tsx';

export const meta: PieceMeta = {
  title: 'Caddis border',
  summary: 'A frame builds itself from pebbles and twigs, each carried in, turned until it fits and pressed against its neighbour.',
  play: 'load',
  mood: 'loud',
  tags: ['frame', 'border', 'pebbles', 'nature', 'build'],
  controls: { seed: { type: 'range', min: 1, max: 30, step: 1, value: 7 } },
  height: 340,
};

export default function Demo({ seed = 7 }: { seed?: number }) {
  return (
    <CaddisBorder key={seed} seed={seed}>
      <strong style={{ display: 'block', fontSize: 'clamp(19px, 6vw, 26px)', lineHeight: 1.2 }}>Field repair kit</strong>
      <span style={{ color: 'var(--sp-quiet)', fontSize: 15 }}>Everything a torn tent needs, in one tin</span>
    </CaddisBorder>
  );
}
