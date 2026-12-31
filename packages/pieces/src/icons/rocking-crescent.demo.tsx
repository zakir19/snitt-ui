import { useState } from 'react';
import type { PieceMeta } from '../kit/meta.ts';
import { RockingCrescent } from './rocking-crescent.tsx';

export const meta: PieceMeta = {
  title: 'Rocking crescent',
  summary: 'Turning on do not disturb tips the moon onto its back, where it rocks in smaller and slower swings until it dozes at a slant.',
  play: 'click',
  mood: 'quiet',
  tags: ['moon', 'sleep', 'toggle', 'notifications', 'night'],
  controls: { size: { type: 'range', min: 32, max: 180, step: 4, value: 140 } },
};

export default function Demo({ size = 140 }: { size?: number }) {
  const [on, setOn] = useState(false);
  return (
    <div style={{ display: 'grid', justifyItems: 'center', gap: 16 }}>
      <RockingCrescent size={size} onPressedChange={setOn} />
      <span style={{ color: 'var(--sp-quiet)', fontSize: 14 }}>{on ? 'Order alerts wait until 07:00' : 'Order alerts are on'}</span>
    </div>
  );
}
