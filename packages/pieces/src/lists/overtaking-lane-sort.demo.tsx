'use client';

import { useState } from 'react';
import type { PieceMeta } from '../kit/meta.ts';
import { OvertakingLaneSort } from './overtaking-lane-sort.tsx';

export const meta: PieceMeta = {
  title: 'Overtaking lane sort',
  summary: 'When the order changes, each row that moves up pulls out, passes the others in an empty lane and pulls back in.',
  play: 'click',
  mood: 'quiet',
  tags: ['sort', 'reorder', 'list', 'traffic', 'flip'],
  height: 390,
  film: ['click:Sort by value'],
};

const orders = [
  { id: 'a', name: 'Aksel Berg', value: 89 },
  { id: 'b', name: 'Noor Haddad', value: 145 },
  { id: 'c', name: 'Jonas Ek', value: 62 },
  { id: 'd', name: 'Maja Lindqvist', value: 412 },
  { id: 'e', name: 'Elin Sand', value: 230 },
];

export default function Demo() {
  const [byValue, setByValue] = useState(false);
  const shown = byValue ? [...orders].sort((a, b) => b.value - a.value) : orders;
  return (
    <div className="sp" style={{ display: 'grid', gap: 12, justifyItems: 'start', width: 'min(100%, 400px)' }}>
      <button type="button" onClick={() => setByValue(!byValue)} style={{ minHeight: 40, padding: '0 16px', borderRadius: 10, background: 'var(--sp-ink)', color: 'var(--sp-paper)', fontWeight: 600 }}>
        {byValue ? 'Sort by arrival' : 'Sort by value'}
      </button>
      <OvertakingLaneSort
        aria-label="Orders to pack"
        items={shown.map(({ id, name, value }) => ({
          id,
          content: (
            <>
              <b>{name}</b>
              <span style={{ color: 'var(--sp-quiet)' }}>€{value}</span>
            </>
          ),
        }))}
      />
    </div>
  );
}
