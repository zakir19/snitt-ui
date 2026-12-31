import type { PieceMeta } from '../kit/meta.ts';
import { StripCurtain } from './strip-curtain.tsx';

export const meta: PieceMeta = {
  title: 'Strip curtain',
  summary: 'Clear plastic door strips hang over the content, and the pointer pushes through so they swing, knock together and settle.',
  play: 'pointer',
  mood: 'quiet',
  tags: ['background', 'curtain', 'plastic', 'doorway', 'pointer'],
  controls: { strip: { type: 'range', min: 24, max: 80, step: 2, value: 40 } },
  height: 360,
  bleed: true,
};

export default function Demo({ strip = 40 }: { strip?: number }) {
  return (
    <StripCurtain strip={strip} style={{ height: 360 }}>
      <div style={{ alignSelf: 'center', justifySelf: 'center', width: 'min(100% - 48px, 320px)', textAlign: 'start' }}>
        <h2 style={{ fontSize: 34, lineHeight: 1.1, fontWeight: 700, letterSpacing: '-0.02em', margin: '0 0 14px' }}>Cold store 2</h2>
        {[
          ['Seam tape', '48 rolls'],
          ['Wax, bars', '210'],
          ['Proofing spray', '96 cans'],
          ['Kept at', '4 °C'],
        ].map(([what, much]) => (
          <p key={what} style={{ display: 'flex', justifyContent: 'space-between', margin: 0, padding: '9px 0', borderTop: '1px solid var(--sp-line)' }}>
            <span>{what}</span>
            <b>{much}</b>
          </p>
        ))}
      </div>
    </StripCurtain>
  );
}
