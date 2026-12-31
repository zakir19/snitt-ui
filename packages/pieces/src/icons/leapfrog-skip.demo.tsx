import { useState } from 'react';
import type { PieceMeta } from '../kit/meta.ts';
import { LeapfrogSkip } from './leapfrog-skip.tsx';

export const meta: PieceMeta = {
  title: 'Leapfrog skip',
  summary: 'On the next track button the rear triangle vaults over the front one and lands ahead, while the front one ducks under it.',
  play: 'click',
  mood: 'quiet',
  tags: ['media', 'next', 'skip', 'player', 'icon'],
  controls: { size: { type: 'range', min: 32, max: 180, step: 4, value: 140 } },
};

const tracks = ['Waxing a shell jacket', 'Boots after salt and slush', 'Packing for three nights'];

export default function Demo({ size = 140 }: { size?: number }) {
  const [track, setTrack] = useState(0);
  return (
    <div style={{ display: 'grid', justifyItems: 'center', gap: 16 }}>
      <LeapfrogSkip size={size} onClick={() => setTrack((now) => (now + 1) % tracks.length)} />
      <span aria-live="polite" style={{ color: 'var(--sp-quiet)', fontSize: 14 }}>
        {tracks[track]}
      </span>
    </div>
  );
}
