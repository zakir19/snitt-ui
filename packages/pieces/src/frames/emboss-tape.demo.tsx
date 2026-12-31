import type { PieceMeta } from '../kit/meta.ts';
import { EmbossTape } from './emboss-tape.tsx';

export const meta: PieceMeta = {
  title: 'Emboss tape',
  summary: 'What you type is punched white into a plastic strip, which clicks forward one notch a letter and curls at the cut end.',
  play: 'type',
  mood: 'loud',
  tags: ['input', 'label', 'typing', 'form', 'physical'],
  controls: { label: { type: 'text', value: 'Name on the locker' } },
  height: 280,
};

export default function Demo({ label = 'Name on the locker' }: { label?: string }) {
  return <EmbossTape label={label} defaultValue="Aksel" />;
}
