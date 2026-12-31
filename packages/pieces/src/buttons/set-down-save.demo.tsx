import { useState } from 'react';
import type { PieceMeta } from '../kit/meta.ts';
import { SetDownSave } from './set-down-save.tsx';

export const meta: PieceMeta = {
  title: 'Set down save',
  summary: 'With unsaved changes the label floats above the button and casts a shadow, and saving drops it flush with a soft thud.',
  play: 'click',
  mood: 'quiet',
  tags: ['button', 'save', 'form', 'unsaved', 'gravity'],
  controls: { label: { type: 'text', value: 'Save customer' } },
  height: 240,
};

export default function Demo({ label = 'Save customer' }: { label?: string }) {
  const [name, setName] = useState('Noor Haddad');
  const [saved, setSaved] = useState('Noor H');

  return (
    <div style={{ display: 'flex', flexDirection: 'column-reverse', gap: 32 }}>
      <SetDownSave label={label} dirty={name !== saved} onSave={() => setSaved(name)} />
      <label style={{ display: 'grid', gap: 6, fontSize: 14, fontWeight: 600 }}>
        Customer name
        <input value={name} onChange={(event) => setName(event.target.value)} style={{ width: 240, height: 40, padding: '0 12px', borderRadius: 10, border: '1px solid var(--input, #8a8f98)', background: 'transparent', color: 'inherit', font: 'inherit', fontWeight: 400 }} />
      </label>
    </div>
  );
}
