'use client';

import { useEffect, useState } from 'react';
import type { PieceMeta } from '../kit/meta.ts';
import { SnowflakeSnips } from './snowflake-snips.tsx';

export const meta: PieceMeta = {
  title: 'Snowflake snips',
  summary: 'Scissors cut a notch from a folded wedge of paper at every step, and at the end it unfolds into a snowflake.',
  play: 'load',
  mood: 'loud',
  tags: ['loader', 'steps', 'paper', 'snowflake', 'scissors'],
  height: 300,
};

export default function Demo() {
  const [tick, setTick] = useState(0);
  useEffect(() => {
    const timer = setInterval(() => setTick((now) => (now + 1) % 14), 480);
    return () => clearInterval(timer);
  }, []);
  // A new key folds a fresh sheet instead of closing the old flake again.
  return <SnowflakeSnips key={tick === 0 ? 'fresh' : 'cutting'} step={tick} label="Building the winter catalogue" doneLabel="Catalogue ready" />;
}
