import type { PieceMeta } from '../kit/meta.ts';
import { Scroller } from '../kit/scroller.tsx';
import { TetheredCallout } from './tethered-callout.tsx';

export const meta: PieceMeta = {
  title: 'Tethered callout',
  summary: 'A note is tied to what it explains by a fine string, and when you scroll it lags until the string pulls taut and tugs it along.',
  play: 'scroll',
  mood: 'loud',
  tags: ['callout', 'annotation', 'tooltip', 'scroll', 'string'],
  film: ['scroll:0.22', 'scroll:0.3', 'wait:1200', 'scroll:0.04', 'wait:150'],
  height: 420,
};

export default function Demo() {
  return (
    <Scroller label="About the storm shell" height={370} style={{ maxWidth: 420 }}>
      <div style={{ padding: '20px 12px 300px' }}>
        <p style={{ margin: '0 0 12px', fontSize: 20, fontWeight: 650 }}>Storm shell, three layers</p>
        <TetheredCallout at={{ x: 50, y: 36 }} note="Taped seam. Every stitch hole is sealed from inside.">
          <svg viewBox="0 0 240 210" style={{ width: '100%', maxWidth: 230, marginInline: 'auto', display: 'block' }} role="img" aria-label="A shell jacket with a seam across the chest">
            <path d="M84 14c10 18 62 18 72 0l34 14 40 92-30 12-20-44v110H60V88l-20 44-30-12 40-92Z" fill="var(--sp-soft)" stroke="var(--sp-ink)" strokeWidth="2" strokeLinejoin="round" />
            <path d="M120 27v171M60 76h120M78 130l8 40M162 130l-8 40" fill="none" stroke="var(--sp-ink)" strokeWidth="1.5" />
            <path d="M60 81h120" fill="none" stroke="var(--sp-ink)" strokeDasharray="4 4" />
          </svg>
        </TetheredCallout>
        <p style={{ color: 'var(--sp-quiet)', lineHeight: 1.6 }}>The shell keeps out sideways rain and lets the heat of the climb through. It packs into its own hood.</p>
      </div>
    </Scroller>
  );
}
