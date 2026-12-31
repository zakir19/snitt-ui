import type { PieceMeta } from '../kit/meta.ts';
import { ChocolateSnapButton } from './chocolate-snap-button.tsx';

export const meta: PieceMeta = {
  title: 'Chocolate snap button',
  summary: 'Point at it and the bar is scored into one square per person, then press and your square snaps off with a jagged edge and your share on it.',
  play: 'click',
  mood: 'loud',
  tags: ['button', 'split', 'payment', 'chocolate', 'share'],
  controls: { label: { type: 'text', value: 'Split the bill' }, share: { type: 'text', value: '€42' } },
  height: 220,
};

export default function Demo({ label = 'Split the bill', share = '€42' }: { label?: string; share?: string }) {
  return <ChocolateSnapButton label={label} share={share} />;
}
