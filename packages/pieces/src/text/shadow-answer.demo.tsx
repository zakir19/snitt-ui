import type { PieceMeta } from '../kit/meta.ts';
import { ShadowAnswer } from './shadow-answer.tsx';

export const meta: PieceMeta = {
  title: 'Shadow answer',
  summary: 'A word casts a shadow that spells another one, and the shadow swings and stretches as you move the sun with the pointer.',
  play: 'pointer',
  mood: 'loud',
  tags: ['heading', 'shadow', 'sun', 'pointer', 'two words'],
  controls: {
    text: { type: 'text', value: 'COLD' },
    shadow: { type: 'text', value: 'WARM' },
  },
  height: 340,
};

export default function Demo({ text = 'COLD', shadow = 'WARM' }: { text?: string; shadow?: string }) {
  return (
    <h2 style={{ fontSize: 96, fontWeight: 850, margin: 0, width: '100%', maxWidth: 480 }}>
      <ShadowAnswer shadow={shadow}>{text}</ShadowAnswer>
    </h2>
  );
}
