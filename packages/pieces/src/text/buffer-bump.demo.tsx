import type { PieceMeta } from '../kit/meta.ts';
import { BufferBump } from './buffer-bump.tsx';

export const meta: PieceMeta = {
  title: 'Buffer bump',
  summary: 'The changing word is pressed together like a buffer, springs out as the next one, and the words behind it ride on its end.',
  play: 'loop',
  mood: 'quiet',
  tags: ['heading', 'rotating words', 'spring', 'squash', 'changing text'],
  controls: { stay: { type: 'range', min: 900, max: 4000, step: 100, value: 1800 } },
  height: 240,
};

const words = ['golf', 'dog walking', 'sailing', 'long commutes'];

export default function Demo({ stay = 1800 }: { stay?: number }) {
  return (
    <h2 style={{ fontSize: 'clamp(28px, 9vw, 46px)', fontWeight: 700, letterSpacing: '-0.02em', margin: 0, width: '100%', maxWidth: 440 }}>
      <BufferBump before="Jackets made for" words={words} after="in rain" stay={stay} />
    </h2>
  );
}
