import type { PieceMeta } from '../kit/meta.ts';
import { DeckleFibres } from './deckle-fibres.tsx';

export const meta: PieceMeta = {
  title: 'Deckle fibres',
  summary: 'The loose fibres on a handmade sheet’s torn edge stand up as the pointer brushes past and slowly lie down again.',
  play: 'pointer',
  mood: 'quiet',
  tags: ['frame', 'paper', 'card', 'canvas', 'pointer'],
  controls: { reach: { type: 'range', min: 20, max: 90, step: 2, value: 46 } },
  film: ['wait:1800', 'move:0.15,0.13', 'move:0.5,0.12', 'move:0.86,0.16', 'move:0.9,0.5', 'wait:200'],
  height: 320,
};

export default function Demo({ reach = 46 }: { reach?: number }) {
  return (
    <DeckleFibres reach={reach}>
      <strong style={{ display: 'block', fontSize: 'clamp(22px, 7vw, 30px)', fontWeight: 650, lineHeight: 1.2 }}>Made by hand</strong>
      <span style={{ color: 'var(--sp-quiet)' }}>Cotton rag paper for every repair note</span>
    </DeckleFibres>
  );
}
