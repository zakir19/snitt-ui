import type { PieceMeta } from '../kit/meta.ts';
import { DotDelivery } from './dot-delivery.tsx';

export const meta: PieceMeta = {
  title: 'Dot delivery',
  summary: 'A ball hops along the tops of the letters, leaves a dot on every bare i and j and lands as the full stop.',
  play: 'load',
  mood: 'loud',
  tags: ['heading', 'bounce', 'ball', 'reveal', 'playful'],
  controls: {
    text: { type: 'text', value: 'Join us in Kiruna.' },
    hop: { type: 'range', min: 80, max: 240, step: 10, value: 160 },
  },
  height: 280,
};

export default function Demo({ text = 'Join us in Kiruna.', hop = 160 }: { text?: string; hop?: number }) {
  return (
    <h2 style={{ fontSize: 'clamp(48px, 15vw, 72px)', fontWeight: 700, margin: 0, width: '100%' }}>
      <DotDelivery key={text + hop} hop={hop}>
        {text}
      </DotDelivery>
    </h2>
  );
}
