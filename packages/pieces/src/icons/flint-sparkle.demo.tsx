import { useState } from 'react';
import type { PieceMeta } from '../kit/meta.ts';
import { FlintSparkle } from './flint-sparkle.tsx';

export const meta: PieceMeta = {
  title: 'Flint sparkle',
  summary: 'The big sparkle strikes the small one twice like flint on steel, sparks fly, and a third sparkle catches from them.',
  play: 'click',
  mood: 'loud',
  tags: ['ai', 'sparkle', 'generate', 'magic', 'assistant'],
  controls: { size: { type: 'range', min: 48, max: 220, step: 4, value: 168 } },
  height: 320,
};

export default function Demo({ size = 168 }: { size?: number }) {
  const [answered, setAnswered] = useState(false);
  return (
    <div style={{ display: 'grid', justifyItems: 'center', gap: 16, textAlign: 'center' }}>
      <FlintSparkle size={size} label="Ask which jacket fits" onClick={() => setAnswered(false)} onLit={() => setAnswered(true)} />
      <span aria-live="polite" style={{ color: 'var(--sp-quiet)', fontSize: 14, minHeight: 20 }}>
        {answered ? 'Take the Fjell shell, size M' : 'Ask which jacket fits'}
      </span>
    </div>
  );
}
