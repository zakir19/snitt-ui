import type { PieceMeta } from '../kit/meta.ts';
import { BufferCouple } from './buffer-couple.tsx';

export const meta: PieceMeta = {
  title: 'Buffer couple',
  summary: 'Words roll in one at a time and bump into those already standing, and each bump runs back down the line, weaker at every word.',
  play: 'load',
  mood: 'quiet',
  tags: ['heading', 'words', 'train', 'collision', 'reveal'],
  controls: { text: { type: 'text', value: 'Orders leave the same day' } },
  height: 240,
};

export default function Demo({ text = 'Orders leave the same day' }: { text?: string }) {
  return (
    <h2 style={{ fontSize: 'clamp(30px, 9vw, 46px)', fontWeight: 650, letterSpacing: '-0.02em', margin: 0, width: '100%' }}>
      <BufferCouple key={text}>{text}</BufferCouple>
    </h2>
  );
}
