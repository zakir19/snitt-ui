import { useState } from 'react';
import type { PieceMeta } from '../kit/meta.ts';
import { BlotHeart } from './blot-heart.tsx';

export const meta: PieceMeta = {
  title: 'Blot heart',
  summary: 'Half a heart is painted by a crease, and pressing folds the empty page onto the wet paint so it opens with the whole heart.',
  play: 'click',
  mood: 'loud',
  tags: ['like', 'heart', 'favourite', 'paint', 'fold'],
  controls: { size: { type: 'range', min: 56, max: 260, step: 4, value: 200 } },
  height: 320,
};

export default function Demo({ size = 200 }: { size?: number }) {
  const [liked, setLiked] = useState(false);
  return (
    <div style={{ display: 'grid', justifyItems: 'center', gap: 16 }}>
      <BlotHeart size={size} label="Save Fjell shell jacket" onPressedChange={setLiked} />
      <span style={{ color: 'var(--sp-quiet)', fontSize: 14 }}>{liked ? 'Fjell shell jacket is on your list' : 'Fjell shell jacket, €240'}</span>
    </div>
  );
}
