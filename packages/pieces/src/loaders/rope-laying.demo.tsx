'use client';

import { useEffect, useState } from 'react';
import type { PieceMeta } from '../kit/meta.ts';
import { RopeLaying } from './rope-laying.tsx';

export const meta: PieceMeta = {
  title: 'Rope laying',
  summary: 'One yarn per parallel task runs into a travelling block that twists them into rope, and the slowest one holds it back.',
  play: 'load',
  mood: 'quiet',
  tags: ['loader', 'progress', 'parallel', 'tasks', 'rope'],
  height: 260,
};

const names = ['Product photos', 'Stock levels', 'Price list'];
/** How far each task is at each moment. Stock levels are the slow one. */
const RUN = [
  [0.22, 0.12, 0.18],
  [0.55, 0.24, 0.4],
  [0.86, 0.36, 0.66],
  [1, 0.46, 0.85],
  [1, 0.64, 1],
  [1, 0.84, 1],
  [1, 1, 1],
];

export default function Demo() {
  const [tick, setTick] = useState(0);
  useEffect(() => {
    const timer = setInterval(() => setTick((now) => (now + 1) % (RUN.length + 3)), 600);
    return () => clearInterval(timer);
  }, []);
  const now = RUN[Math.min(tick, RUN.length - 1)] ?? [];
  return <RopeLaying label="Publishing the winter range" tasks={names.map((name, index) => ({ name, done: now[index] ?? 0 }))} />;
}
