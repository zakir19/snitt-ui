import type { PieceMeta } from '../kit/meta.ts';
import { PaperRoll } from './paper-roll.tsx';

export const meta: PieceMeta = {
  title: 'Paper roll',
  summary: 'A message box pays out paper from a roll as you write, and the roll grows thinner with every character until it runs out.',
  play: 'type',
  mood: 'loud',
  tags: ['textarea', 'limit', 'counter', 'paper', 'message'],
  controls: { label: { type: 'text', value: 'Note on the parcel' } },
  height: 320,
};

export default function Demo({ label = 'Note on the parcel' }: { label?: string }) {
  return <PaperRoll label={label} maxLength={60} defaultValue="Hi Aksel, the new lining is in. " />;
}
