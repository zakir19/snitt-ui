import { useRef, useState } from 'react';
import { useFrame } from '../kit/live.ts';
import type { PieceMeta } from '../kit/meta.ts';
import { hash } from '../kit/random.ts';
import { JarBelt } from './jar-belt.tsx';

export const meta: PieceMeta = {
  title: 'Jar belt',
  summary: 'Each minute’s orders drop into a jar that rides off along a belt, and pausing holds the belt while new ones wait in a funnel.',
  play: 'loop',
  mood: 'loud',
  tags: ['chart', 'live', 'stream', 'count', 'factory'],
  height: 370,
};

/** Made-up orders, the same on every visit. */
const minute = (i: number): { at: string; count: number } => ({
  at: `${String(9 + Math.floor(i / 60)).padStart(2, '0')}:${String(i % 60).padStart(2, '0')}`,
  count: 3 + Math.floor(hash(i, 5) * 12),
});

export default function Demo() {
  const [count, setCount] = useState(12);
  const box = useRef<HTMLDivElement>(null);
  const next = useRef(0.2);
  useFrame(box, ({ time, still }) => {
    if (still || time < next.current) return;
    next.current = time + 1.8;
    setCount((old) => old + 1);
  });
  const from = Math.max(0, count - 40);
  return (
    <div ref={box} style={{ width: '100%', maxWidth: 520 }}>
      <JarBelt label="Orders per minute" data={Array.from({ length: count - from }, (_, i) => minute(from + i))} unit="orders" />
    </div>
  );
}
