'use client';

import { useEffect, useState } from 'react';
import type { PieceMeta } from '../kit/meta.ts';
import { KettleLid } from './kettle-lid.tsx';

export const meta: PieceMeta = {
  title: 'Kettle lid',
  summary: 'A long job warms a kettle, the lid chatters as the end comes near, then lifts on a puff of steam that carries the result up.',
  play: 'load',
  mood: 'quiet',
  tags: ['progress', 'export', 'loading', 'done', 'kettle'],
  height: 340,
};

export default function Demo() {
  const [progress, setProgress] = useState(0.6);
  useEffect(() => {
    // Stands in for a real job: it starts over a while after it is done.
    const timer = setTimeout(() => setProgress(progress >= 1 ? 0 : Math.min(1, progress + 0.02)), progress >= 1 ? 4000 : 100);
    return () => clearTimeout(timer);
  }, [progress]);
  return (
    <KettleLid progress={progress} label="Order export">
      1,248 orders are ready
    </KettleLid>
  );
}
