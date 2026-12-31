import { useRef, useState } from 'react';
import { useFrame } from '../kit/live.ts';
import type { PieceMeta } from '../kit/meta.ts';
import { TideMark } from './tide-mark.tsx';

export const meta: PieceMeta = {
  title: 'Tide mark',
  summary: 'A live level rises and falls, and each peak leaves a dated wrack line that stays until higher water washes it away.',
  play: 'loop',
  mood: 'quiet',
  tags: ['chart', 'live', 'peak', 'record', 'tide'],
  height: 380,
};

/** A made-up gauge at the jetty: a quick swell on a slow tide, one reading every ten minutes. */
const reading = (i: number): { at: string; value: number } => {
  const minutes = i * 10;
  return {
    at: `${String(Math.floor(minutes / 60) % 24).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`,
    // A slow tide, the swell on it, and a surge of wind every ninety readings.
    value: Math.round(48 + 14 * Math.sin(i * 0.045 + 1.2) + 14 * Math.sin(i * 0.5) + 4 * Math.sin(i * 1.3) + 34 * Math.exp(-((((i % 90) - 7) / 9) ** 2))),
  };
};
const START = 84;

export default function Demo() {
  const [count, setCount] = useState(START);
  const box = useRef<HTMLDivElement>(null);
  const next = useRef(0);
  useFrame(box, ({ time, still }) => {
    if (still || time < next.current) return;
    next.current = time + 0.25;
    setCount((old) => old + 1);
  });
  return (
    <div ref={box} style={{ width: '100%', maxWidth: 520 }}>
      <TideMark label="Water level at the Visby jetty" data={Array.from({ length: Math.min(count, 120) }, (_, i) => reading(count - Math.min(count, 120) + i))} />
    </div>
  );
}
