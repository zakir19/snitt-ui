import { useState } from 'react';
import type { PieceMeta } from '../kit/meta.ts';
import { ScrewedBulb } from './screwed-bulb.tsx';

export const meta: PieceMeta = {
  title: 'Screwed bulb',
  summary: 'Each press twists the bulb a quarter turn further into its socket, it flickers on the third and lights on the fourth.',
  play: 'click',
  mood: 'quiet',
  times: 4,
  tags: ['light', 'bulb', 'toggle', 'idea', 'screw'],
  controls: { size: { type: 'range', min: 48, max: 200, step: 4, value: 160 } },
  height: 300,
};

export default function Demo({ size = 160 }: { size?: number }) {
  const [lit, setLit] = useState(false);
  return (
    <div style={{ display: 'grid', justifyItems: 'center', gap: 16 }}>
      <ScrewedBulb size={size} label="Workshop light" onPressedChange={setLit} />
      <span style={{ color: 'var(--sp-quiet)', fontSize: 14 }}>{lit ? 'The workshop light is on' : 'Screw in the workshop light'}</span>
    </div>
  );
}
