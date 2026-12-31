import type { PieceMeta } from '../kit/meta.ts';
import { PaperUnfold } from './paper-unfold.tsx';

export const meta: PieceMeta = {
  title: 'Paper unfold',
  summary: 'Each word hangs folded behind its upper edge and drops open, one after the other, when the heading appears.',
  play: 'load',
  mood: 'loud',
  tags: ['heading', 'reveal', 'fold', '3d', 'words'],
  controls: { text: { type: 'text', value: 'Repairs that outlast the jacket' } },
};

export default function Demo({ text = 'Repairs that outlast the jacket' }: { text?: string }) {
  return (
    <h2 style={{ fontSize: 'clamp(28px, 8vw, 44px)', lineHeight: 1.1, fontWeight: 650, letterSpacing: '-0.02em', textAlign: 'center', margin: 0 }}>
      <PaperUnfold key={text}>{text}</PaperUnfold>
    </h2>
  );
}
