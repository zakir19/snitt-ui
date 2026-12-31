import type { PieceMeta } from '../kit/meta.ts';
import { LichtenbergBurn } from './lichtenberg-burn.tsx';

export const meta: PieceMeta = {
  title: 'Lichtenberg burn',
  summary: 'Set two nails in a board and charred branches fork out from both and feel about until two twigs meet and the whole path flashes.',
  play: 'click',
  times: 2,
  mood: 'loud',
  tags: ['background', 'wood', 'lightning', 'fractal', 'burn'],
  controls: { forking: { type: 'range', min: 0.1, max: 1, step: 0.05, value: 0.6 } },
  height: 360,
  bleed: true,
};

export default function Demo({ forking = 0.6 }: { forking?: number }) {
  return <LichtenbergBurn forking={forking} style={{ height: 360 }} />;
}
