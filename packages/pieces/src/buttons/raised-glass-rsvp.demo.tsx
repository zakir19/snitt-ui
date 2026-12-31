import type { PieceMeta } from '../kit/meta.ts';
import { RaisedGlassRsvp } from './raised-glass-rsvp.tsx';

export const meta: PieceMeta = {
  title: 'Raised glass RSVP',
  summary: 'Accepting swings a glass in from each end until the rims meet above the label, where they ring and the drink slops and settles.',
  play: 'click',
  mood: 'loud',
  tags: ['button', 'rsvp', 'invitation', 'toast', 'celebrate'],
  controls: { label: { type: 'text', value: 'Accept invitation' } },
  height: 240,
};

export default function Demo({ label = 'Accept invitation' }: { label?: string }) {
  return <RaisedGlassRsvp label={label} />;
}
