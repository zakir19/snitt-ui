'use client';

import { useState } from 'react';
import type { PieceMeta } from '../kit/meta.ts';
import { BadgeMoult } from './badge-moult.tsx';

export const meta: PieceMeta = {
  title: 'Badge moult',
  summary: 'On promotion the old rank badge splits down the middle like a shed skin, and the new one climbs out soft and creased before it hardens.',
  play: 'click',
  mood: 'loud',
  tags: ['badge', 'rank', 'level up', 'promotion', 'achievement'],
  height: 340,
};

const ranks = ['Repair apprentice', 'Repair maker', 'Repair master'];

export default function Demo() {
  const [level, setLevel] = useState(0);
  return (
    <div className="sp" style={{ display: 'grid', justifyItems: 'center', gap: 28 }}>
      <BadgeMoult rank={ranks[level % ranks.length]!} />
      <button type="button" onClick={() => setLevel(level + 1)} style={{ minHeight: 44, padding: '0 20px', borderRadius: 10, background: 'var(--sp-ink)', color: 'var(--sp-paper)', fontWeight: 600 }}>
        Promote Aksel
      </button>
    </div>
  );
}
