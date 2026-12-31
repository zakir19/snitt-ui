import type { PieceMeta } from '../kit/meta.ts';
import { SparklerCheck } from './sparkler-check.tsx';

export const meta: PieceMeta = {
  title: 'Sparkler check',
  summary: 'Ticking lights a sparkler point that draws the tick and spits sparks, and the glowing trail cools behind it into ink.',
  play: 'click',
  mood: 'loud',
  tags: ['checkbox', 'sparkler', 'tick', 'celebration', 'form'],
  controls: { label: { type: 'text', value: 'Pack the sparklers' } },
  height: 300,
};

export default function Demo({ label = 'Pack the sparklers' }: { label?: string }) {
  return (
    <div style={{ display: 'grid', justifyItems: 'start', gap: 6 }}>
      <SparklerCheck>{label}</SparklerCheck>
      <SparklerCheck defaultChecked>Pitch the tent</SparklerCheck>
      <SparklerCheck>Fill the water cans</SparklerCheck>
    </div>
  );
}
