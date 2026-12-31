import { useState } from 'react';
import type { PieceMeta } from '../kit/meta.ts';
import { CorkStone } from './cork-stone.tsx';

export const meta: PieceMeta = {
  title: 'Cork and stone',
  summary: 'When a list changes, old rows sink like stones and new ones rise past the line like corks and bob to rest, while the others ride the swell.',
  play: 'click',
  mood: 'quiet',
  tags: ['list', 'update', 'add and remove', 'water', 'animation'],
  height: 330,
};

const LISTS = [
  [['a', 'Sew the zip on order 1058'], ['b', 'Order waxed cotton'], ['c', 'Call Noor Haddad back'], ['d', 'Count the wool socks']],
  [['b', 'Order waxed cotton'], ['e', 'Send the May invoices'], ['d', 'Count the wool socks'], ['f', 'Photograph the Fjäll shell']],
] as const;

export default function Demo() {
  const [at, setAt] = useState(0);
  return (
    <div className="sp" style={{ display: 'grid', gap: 12, width: 'min(100%, 400px)' }}>
      <CorkStone rows={LISTS[at]!.map(([id, content]) => ({ id, content }))} />
      <button type="button" onClick={() => setAt(1 - at)} style={{ justifySelf: 'start', minHeight: 44, padding: '0 18px', borderRadius: 10, border: '1.5px solid', background: 'none', color: 'inherit', font: 'inherit', fontWeight: 600, cursor: 'pointer' }}>
        {at ? 'Back to today' : 'Show tomorrow'}
      </button>
    </div>
  );
}
