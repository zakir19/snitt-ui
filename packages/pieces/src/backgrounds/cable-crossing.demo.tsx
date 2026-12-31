import type { PieceMeta } from '../kit/meta.ts';
import { Scroller } from '../kit/scroller.tsx';
import { CableCrossing } from './cable-crossing.tsx';

export const meta: PieceMeta = {
  title: 'Cable crossing',
  summary: 'Ropes of knitting hang straight until you scroll, then cross over and under in turn and plait a cable.',
  play: 'scroll',
  mood: 'quiet',
  tags: ['background', 'scroll', 'knitting', 'cable', 'textile'],
  height: 360,
  bleed: true,
};

export default function Demo() {
  return (
    <Scroller label="A cable being knitted" height={360} style={{ borderRadius: 0 }}>
      <CableCrossing height={360} />
    </Scroller>
  );
}
