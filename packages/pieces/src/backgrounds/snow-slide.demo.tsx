import type { PieceMeta } from '../kit/meta.ts';
import { SnowSlide } from './snow-slide.tsx';

export const meta: PieceMeta = {
  title: 'Snow slide',
  summary: 'Snow gathers on every heading and box, grows a soft overhang, then one slab lets go and slides off with a puff.',
  play: 'loop',
  mood: 'loud',
  tags: ['background', 'snow', 'winter', 'weather', 'canvas'],
  controls: { snowfall: { type: 'range', min: 0.3, max: 3, step: 0.1, value: 1 } },
  height: 360,
  bleed: true,
};

export default function Demo({ snowfall = 1 }: { snowfall?: number }) {
  return (
    <SnowSlide snowfall={snowfall} style={{ height: 360 }}>
      <div style={{ alignSelf: 'center', justifySelf: 'center', display: 'grid', justifyItems: 'center', gap: 40, width: 'min(100% - 40px, 340px)', paddingTop: 22 }}>
        <h2 data-snow style={{ margin: 0, padding: '12px 26px 14px', borderRadius: 12, background: 'var(--sp-card)', color: 'var(--sp-ink)', fontSize: 34, lineHeight: 1.1, fontWeight: 750, letterSpacing: '-0.02em' }}>
          Winter is in
        </h2>
        <div data-snow style={{ justifySelf: 'start', width: '72%', padding: '16px 18px', borderRadius: 12, background: 'var(--sp-card)', color: 'var(--sp-ink)' }}>
          <b>Down parkas</b>
          <p style={{ margin: 0, color: 'var(--sp-quiet)' }}>From 2 490 kr</p>
        </div>
        <div data-snow style={{ justifySelf: 'end', width: '66%', padding: '16px 18px', borderRadius: 12, background: 'var(--sp-card)', color: 'var(--sp-ink)' }}>
          <b>Wool hats</b>
          <p style={{ margin: 0, color: 'var(--sp-quiet)' }}>Knitted in Borås</p>
        </div>
      </div>
    </SnowSlide>
  );
}
