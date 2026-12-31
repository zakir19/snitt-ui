import { useState } from 'react';
import type { PieceMeta } from '../kit/meta.ts';
import { SharpenedEdit } from './sharpened-edit.tsx';

export const meta: PieceMeta = {
  title: 'Sharpened edit',
  summary: 'Start editing and the pencil twists in a sharpener, sheds a spiral of shaving and comes out with a fine point.',
  play: 'click',
  mood: 'quiet',
  tags: ['edit', 'pencil', 'write', 'rename', 'icon'],
  controls: { size: { type: 'range', min: 48, max: 180, step: 4, value: 140 } },
  height: 300,
};

export default function Demo({ size = 140 }: { size?: number }) {
  const [editing, setEditing] = useState(false);
  const [note, setNote] = useState('Leave with Jonas Ek');
  return (
    <div style={{ display: 'grid', justifyItems: 'center', gap: 16 }}>
      <SharpenedEdit size={size} label="Edit delivery note" onPressedChange={setEditing} />
      <input
        aria-label="Delivery note"
        value={note}
        readOnly={!editing}
        onChange={(event) => setNote(event.target.value)}
        style={{ width: 'min(100%, 240px)', padding: '6px 10px', borderRadius: 8, border: `1px solid ${editing ? 'var(--input, #8a8f98)' : 'transparent'}`, background: 'transparent', color: 'inherit', font: 'inherit', textAlign: 'center' }}
      />
    </div>
  );
}
