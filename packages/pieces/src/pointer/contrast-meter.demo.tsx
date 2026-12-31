import type { PieceMeta } from '../kit/meta.ts';
import { ContrastMeter } from './contrast-meter.tsx';

export const meta: PieceMeta = {
  title: 'Contrast meter',
  summary: 'Move a light meter over a design and its needle swings to the contrast of the text under your hand, against whatever lies behind it.',
  play: 'pointer',
  mood: 'quiet',
  tags: ['contrast', 'accessibility', 'design tool', 'inspect', 'gauge'],
  controls: { needs: { type: 'choice', options: ['3', '4.5', '7'], value: '4.5', label: 'Ratio text needs' } },
  height: 410,
};

export default function Demo({ needs = '4.5' }: { needs?: string }) {
  return (
    <ContrastMeter key={needs} needs={Number(needs)}>
      <div style={{ display: 'grid', gap: 10, padding: 22, background: '#1f3a31', color: '#f6efdf' }}>
        <strong style={{ fontSize: 26, letterSpacing: '-0.03em', lineHeight: 1.1 }}>Coats that get old with you</strong>
        <span style={{ color: '#b9c9bb' }}>Waxed cotton, sewn in Umeå since 1974.</span>
        <span style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
          <span style={{ padding: '9px 14px', borderRadius: 9, background: '#ffb38a', color: '#2b1408', fontWeight: 650 }}>See the coats</span>
          {/* A size that is sold out may be weak. The meter says so all the same. */}
          <span role="button" aria-disabled="true" style={{ color: '#5f7f70' }}>
            Sold out in S
          </span>
        </span>
      </div>
    </ContrastMeter>
  );
}
