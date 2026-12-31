import type { PieceMeta } from '../kit/meta.ts';
import { CarbonCopy } from './carbon-copy.tsx';

export const meta: PieceMeta = {
  title: 'Carbon copy',
  summary: 'Copying lifts the top leaf of the field off a blue carbon impression, which tears free and flies into the clipboard.',
  play: 'click',
  mood: 'quiet',
  tags: ['button', 'copy', 'clipboard', 'paper', 'field'],
  controls: { code: { type: 'text', value: 'NORD-4417-SE' } },
  height: 240,
};

export default function Demo({ code = 'NORD-4417-SE' }: { code?: string }) {
  return <CarbonCopy label="Tracking number" value={code} />;
}
