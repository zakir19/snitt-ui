'use client';

import { useState } from 'react';
import type { PieceMeta } from '../kit/meta.ts';
import { CockedStrips } from './cocked-strips.tsx';

export const meta: PieceMeta = {
  title: 'Cocked strips',
  summary: 'Flag a row and it sits jogged sideways out of the stack like a flight strip, and it keeps that offset through every reorder.',
  play: 'click',
  mood: 'quiet',
  tags: ['list', 'flag', 'reorder', 'queue', 'strips'],
  height: 390,
  film: ['click:Flag Noor Haddad', 'click:Sort by name'],
};

const pickups = [
  { id: '1', time: '09:15', title: 'Aksel Berg', detail: 'Order 2041, 2 parcels' },
  { id: '2', time: '09:40', title: 'Noor Haddad', detail: 'Order 2044, 1 parcel' },
  { id: '3', time: '10:05', title: 'Maja Lindqvist', detail: 'Order 2039, 4 parcels' },
  { id: '4', time: '10:30', title: 'Jonas Ek', detail: 'Order 2047, 1 parcel' },
  { id: '5', time: '11:00', title: 'Elin Sand', detail: 'Order 2050, 3 parcels' },
];

export default function Demo() {
  const [byName, setByName] = useState(false);
  const items = byName ? [...pickups].sort((a, b) => a.title.localeCompare(b.title, 'en')) : pickups;
  return (
    <div className="sp" style={{ display: 'grid', gap: 12, justifyItems: 'start', width: 'min(100%, 360px)' }}>
      <button type="button" onClick={() => setByName(!byName)} style={{ minHeight: 40, padding: '0 16px', borderRadius: 10, background: 'var(--sp-ink)', color: 'var(--sp-paper)', fontWeight: 600 }}>
        {byName ? 'Sort by time' : 'Sort by name'}
      </button>
      <CockedStrips aria-label="Pickups today" items={items} />
    </div>
  );
}
