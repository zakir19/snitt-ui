import { useState } from 'react';
import type { PieceMeta } from '../kit/meta.ts';
import { SaggingTruck } from './sagging-truck.tsx';

export const meta: PieceMeta = {
  title: 'Sagging truck',
  summary: 'A parcel drops onto the delivery truck, the rear springs sink while the nose lifts, and it pulls away tail heavy and rocking.',
  play: 'click',
  mood: 'quiet',
  tags: ['delivery', 'shipping', 'truck', 'send', 'parcel'],
  controls: { size: { type: 'range', min: 96, max: 300, step: 4, value: 240 } },
  height: 300,
};

export default function Demo({ size = 240 }: { size?: number }) {
  const [sent, setSent] = useState(0);
  return (
    <div style={{ display: 'grid', justifyItems: 'center', gap: 16 }}>
      <SaggingTruck size={size} label={`Ship order ${1042 + sent}`} onSent={() => setSent((now) => now + 1)} />
      <span aria-live="polite" style={{ color: 'var(--sp-quiet)', fontSize: 14 }}>
        {sent ? `Order ${1041 + sent} is on its way` : 'Ship order 1042'}
      </span>
    </div>
  );
}
