import { useState } from 'react';
import type { PieceMeta } from '../kit/meta.ts';
import { PlumbLocator } from './plumb-locator.tsx';

export const meta: PieceMeta = {
  title: 'Plumb locator',
  summary: 'While the place is found, the map pin circles on a thread like a plumb bob, until the swing dies and its point rests on the spot.',
  play: 'load',
  mood: 'quiet',
  tags: ['map', 'location', 'pin', 'search', 'loading'],
  controls: { size: { type: 'range', min: 40, max: 240, step: 4, value: 168 } },
  height: 320,
};

export default function Demo({ size = 168 }: { size?: number }) {
  const [run, setRun] = useState(0);
  return (
    <div style={{ display: 'grid', justifyItems: 'center', gap: 16 }}>
      <PlumbLocator key={run} size={size} label="Nordlund & Co, Götgatan 12" />
      <button type="button" className="sp" onClick={() => setRun(run + 1)} style={{ border: 0, background: 'none', padding: 8, color: 'inherit', font: 'inherit', fontSize: 14, cursor: 'pointer', textDecoration: 'underline' }}>
        Find the shop again
      </button>
    </div>
  );
}
