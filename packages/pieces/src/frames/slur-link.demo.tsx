import { useState } from 'react';
import type { PieceMeta } from '../kit/meta.ts';
import { SlurLink } from './slur-link.tsx';

export const meta: PieceMeta = {
  title: 'Slur link',
  summary: 'Two words are tied by a slur like notes, and it flexes to stay on them as the text wraps another way.',
  play: 'drag',
  mood: 'quiet',
  tags: ['text', 'link', 'annotation', 'music', 'words'],
  film: ['wait:1400', 'drag:-90,0:Column width', 'wait:700', 'drag:-40,0:Column width', 'wait:700'],
  height: 320,
};

export default function Demo() {
  const [width, setWidth] = useState(100);
  return (
    <div className="sp" style={{ width: 'min(100%, 420px)', display: 'grid', gap: 16 }}>
      <div style={{ width: `${width}%`, minHeight: 190 }}>
        <SlurLink from="Wash" to="proof" style={{ fontSize: 21 }}>
          Wash it, then proof it again. The coating wakes up under a warm iron.
        </SlurLink>
      </div>
      <label style={{ display: 'grid', fontSize: 14, color: 'var(--sp-quiet)' }}>
        Column width
        <input type="range" min={60} max={100} value={width} onChange={(event) => setWidth(Number(event.target.value))} />
      </label>
    </div>
  );
}
