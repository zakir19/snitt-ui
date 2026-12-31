import type { PieceMeta } from '../kit/meta.ts';
import { BuckledTittle } from './buckled-tittle.tsx';

export const meta: PieceMeta = {
  title: 'Buckled tittle',
  summary: 'The dot of the information sign drops onto its stem, which buckles under it, springs straight and flicks it back into place.',
  play: 'hover',
  mood: 'quiet',
  tags: ['information', 'info', 'help', 'hint', 'typography'],
  controls: { size: { type: 'range', min: 32, max: 200, step: 4, value: 156 } },
  height: 300,
};

export default function Demo({ size = 156 }: { size?: number }) {
  return (
    <div style={{ display: 'grid', justifyItems: 'center', gap: 16 }}>
      <BuckledTittle size={size} label="About the waterproof rating" />
      <span style={{ color: 'var(--sp-quiet)', fontSize: 14 }}>Waterproof to 20,000 mm</span>
    </div>
  );
}
