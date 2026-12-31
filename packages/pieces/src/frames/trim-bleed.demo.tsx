import type { PieceMeta } from '../kit/meta.ts';
import { TrimBleed } from './trim-bleed.tsx';

export const meta: PieceMeta = {
  title: 'Trim bleed',
  summary: 'Colour prints over the edge, crop marks settle at the corners, and a blade runs along them so the offcuts drop away.',
  play: 'load',
  mood: 'loud',
  tags: ['frame', 'print', 'poster', 'reveal', 'cut'],
  controls: { title: { type: 'text', value: 'Made for wet weather' } },
  height: 380,
};

export default function Demo({ title = 'Made for wet weather' }: { title?: string }) {
  return (
    <TrimBleed key={title}>
      <h2 style={{ fontSize: 'clamp(24px, 7.4vw, 40px)', lineHeight: 1.02, fontWeight: 750, letterSpacing: '-0.03em', margin: 0 }}>{title}</h2>
      <p style={{ margin: '12px 0 0', fontSize: 15 }}>Nordlund & Co, winter catalogue</p>
    </TrimBleed>
  );
}
