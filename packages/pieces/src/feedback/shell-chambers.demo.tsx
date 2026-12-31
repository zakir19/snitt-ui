'use client';

import { useState } from 'react';
import type { PieceMeta } from '../kit/meta.ts';
import { ShellChambers } from './shell-chambers.tsx';

export const meta: PieceMeta = {
  title: 'Shell chambers',
  summary: 'Each day of a streak grows one new chamber on a spiral shell, a little larger than the last, and a missed day stays dark.',
  play: 'click',
  mood: 'quiet',
  times: 3,
  tags: ['streak', 'habit', 'days', 'spiral', 'progress'],
  height: 380,
};

const history = [true, true, true, true, true, true, true, false, true, true, true, true, true, true, true, true];
const button = { minHeight: 44, padding: '0 18px', borderRadius: 10, fontWeight: 600, whiteSpace: 'nowrap' } as const;

export default function Demo() {
  const [days, setDays] = useState(history);
  return (
    <div className="sp" style={{ display: 'grid', justifyItems: 'center', gap: 12, width: '100%', maxWidth: 320 }}>
      <ShellChambers days={days} />
      <div style={{ display: 'flex', gap: 8 }}>
        <button type="button" onClick={() => setDays([...days, true])} style={{ ...button, background: 'var(--sp-ink)', color: 'var(--sp-paper)' }}>
          Mark today done
        </button>
        <button type="button" onClick={() => setDays([...days, false])} style={{ ...button, background: 'var(--sp-soft)' }}>
          Skip a day
        </button>
      </div>
    </div>
  );
}
