'use client';

import { useEffect, useState } from 'react';
import type { PieceMeta } from '../kit/meta.ts';
import { CurlingSweep } from './curling-sweep.tsx';

export const meta: PieceMeta = {
  title: 'Curling sweep',
  summary: 'A curling stone glides to the rings as progress rises, and two brooms scrub hard in front of it when it slows.',
  play: 'load',
  mood: 'loud',
  tags: ['loader', 'progress', 'upload', 'curling', 'sport'],
  height: 240,
};

/** A plausible upload: fast, then a slow patch, then done. Each step lasts 400 ms. */
const RUN = [4, 18, 33, 46, 50, 53, 56, 68, 82, 94, 100, 100, 100, 100, 100, 100];

export default function Demo() {
  const [step, setStep] = useState(0);
  useEffect(() => {
    const timer = setInterval(() => setStep((now) => (now + 1) % RUN.length), 400);
    return () => clearInterval(timer);
  }, []);
  // A new key at the start of each run puts the stone back without sliding it backwards.
  return <CurlingSweep key={step < 1 ? 'start' : 'run'} value={RUN[step] ?? 0} label="Sending 24 product photos" doneLabel="24 photos sent" />;
}
