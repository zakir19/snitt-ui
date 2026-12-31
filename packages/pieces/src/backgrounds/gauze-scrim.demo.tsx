import type { PieceMeta } from '../kit/meta.ts';
import { Scroller } from '../kit/scroller.tsx';
import { GauzeScrim } from './gauze-scrim.tsx';

export const meta: PieceMeta = {
  title: 'Gauze scrim',
  summary: 'Scroll and the light moves behind a painted gauze, so the summer scene fades and an evening scene shows through the weave.',
  play: 'scroll',
  mood: 'loud',
  tags: ['background', 'scroll', 'theatre', 'reveal', 'scene'],
  controls: { glow: { type: 'color', value: '#ffab45' } },
  height: 360,
  bleed: true,
};

export default function Demo({ glow = '#ffab45' }: { glow?: string }) {
  return (
    <Scroller label="Summer turns to evening" height={360} style={{ borderRadius: 0 }}>
      <GauzeScrim height={360} glow={glow} />
    </Scroller>
  );
}
