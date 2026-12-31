import type { PieceMeta } from '../kit/meta.ts';
import { ThreadedRibbon } from './threaded-ribbon.tsx';

export const meta: PieceMeta = {
  title: 'Threaded ribbon',
  summary: 'A needle threads a ribbon in and out of the slits round a card, and when it comes home the ribbon pulls tight and ties a bow.',
  play: 'load',
  mood: 'loud',
  tags: ['frame', 'ribbon', 'lace', 'bow', 'gift', 'card'],
  controls: { text: { type: 'text', value: 'Mended by hand' } },
  height: 320,
};

export default function Demo({ text = 'Mended by hand' }: { text?: string }) {
  return (
    <ThreadedRibbon key={text}>
      <h2 style={{ margin: 0, fontSize: 28, lineHeight: 1.15, fontWeight: 700, letterSpacing: '-0.02em', textWrap: 'balance' }}>{text}</h2>
      <p style={{ margin: '8px 0 0', fontSize: 15, color: 'var(--sp-quiet)', textWrap: 'balance' }}>Your jacket is ready to collect</p>
    </ThreadedRibbon>
  );
}
