import { useEffect, useState } from 'react';
import type { PieceMeta } from '../kit/meta.ts';
import { JellyUnmould } from './jelly-unmould.tsx';

export const meta: PieceMeta = {
  title: 'Jelly unmould',
  summary: 'The placeholder is a mould over the content. It loosens with a small twist, lifts straight off, and what was inside wobbles once and sets.',
  play: 'load',
  mood: 'loud',
  tags: ['skeleton', 'placeholder', 'loading', 'reveal', 'card'],
  height: 300,
};

export default function Demo() {
  const [round, setRound] = useState(0);
  const ready = round % 2 === 1;
  useEffect(() => {
    const timer = setTimeout(() => setRound(round + 1), ready ? 3800 : 700);
    return () => clearTimeout(timer);
  }, [round, ready]);
  return (
    <div style={{ display: 'grid', gap: 14, width: 'min(100%, 340px)', paddingTop: 40 }}>
      <JellyUnmould ready={ready}>
        <div style={{ display: 'grid', gap: 4, padding: '18px 20px', borderRadius: 16, background: 'var(--sp-tone)', color: 'var(--sp-on-tone)' }}>
          <strong style={{ fontSize: 34, letterSpacing: '-0.04em', lineHeight: 1.1 }}>40 037 kr</strong>
          <span>Sold this week, in 26 orders</span>
        </div>
      </JellyUnmould>
    </div>
  );
}
