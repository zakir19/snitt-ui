import { useState } from 'react';
import type { PieceMeta } from '../kit/meta.ts';
import { HoopBurst } from './hoop-burst.tsx';

export const meta: PieceMeta = {
  title: 'Hoop burst',
  summary: 'The next view leaps through the old one: the paper bulges, splits into a star, and its flaps fold back out of the frame.',
  play: 'click',
  mood: 'loud',
  tags: ['page transition', 'paper', 'reveal', 'tear', 'card'],
  height: 330,
};

const VIEWS = {
  closed: { title: 'The autumn jacket', text: 'Comes on 3 September, in four colours.', action: 'Show me', back: '#e9d8b4', ink: '#2b2110' },
  open: { title: 'Fjäll shell', text: 'Waxed cotton, two pockets, a hood that stays up.', action: 'Close it again', back: '#1f3a31', ink: '#f6efdf' },
};

export default function Demo() {
  const [view, setView] = useState<keyof typeof VIEWS>('closed');
  const { title, text, action, back, ink } = VIEWS[view];
  return (
    <HoopBurst view={view} style={{ width: 'min(100%, 420px)', height: 250 }}>
      <div style={{ display: 'grid', alignContent: 'end', justifyItems: 'start', gap: 8, height: '100%', padding: 24, background: back, color: ink }}>
        <strong style={{ fontSize: 30, letterSpacing: '-0.035em', lineHeight: 1.05 }}>{title}</strong>
        <span>{text}</span>
        <button type="button" onClick={() => setView(view === 'closed' ? 'open' : 'closed')} style={{ minHeight: 44, marginTop: 8, padding: '0 18px', borderRadius: 10, border: '1.5px solid', color: 'inherit', fontWeight: 600 }}>
          {action}
        </button>
      </div>
    </HoopBurst>
  );
}
