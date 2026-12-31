import { useState } from 'react';
import type { PieceMeta } from '../kit/meta.ts';
import { WoundCamera } from './wound-camera.tsx';

export const meta: PieceMeta = {
  title: 'Wound camera',
  summary: 'The shutter clicks, then the lever on top is thumbed round in ratchet steps and springs back while the frame counter turns over.',
  play: 'click',
  mood: 'quiet',
  tags: ['camera', 'photo', 'shutter', 'capture', 'film'],
  controls: { size: { type: 'range', min: 48, max: 200, step: 4, value: 160 } },
  height: 300,
};

export default function Demo({ size = 160 }: { size?: number }) {
  const [taken, setTaken] = useState(0);
  return (
    <div style={{ display: 'grid', justifyItems: 'center', gap: 16 }}>
      <WoundCamera size={size} label="Photograph the repair" onShot={() => setTaken((now) => now + 1)} />
      <span aria-live="polite" style={{ color: 'var(--sp-quiet)', fontSize: 14 }}>
        {taken ? `${taken} added to order 1042` : 'Photograph the repair'}
      </span>
    </div>
  );
}
