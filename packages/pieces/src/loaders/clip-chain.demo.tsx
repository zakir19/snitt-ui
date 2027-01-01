import { useEffect, useState } from 'react';
import type { PieceMeta } from '../kit/meta.ts';
import { ClipChain } from './clip-chain.tsx';

export const meta: PieceMeta = {
  title: 'Clip chain',
  summary: 'A magnet lifts paperclips off a tray one by one as progress rises, each hanging from the one before. When the work fails, the lower half drops.',
  play: 'load',
  mood: 'quiet',
  tags: ['loader', 'progress', 'upload', 'magnet', 'paperclip', 'attachments'],
  controls: {
    fails: { type: 'switch', value: false, label: 'It goes wrong' },
    clips: { type: 'range', min: 3, max: 12, step: 1, value: 8, label: 'Clips' },
  },
  height: 340,
};

/** An upload the way they go: quick, then a slow patch, then the rest. One number every 450 ms. */
const RUN = [0, 8, 20, 32, 41, 47, 52, 58, 66, 79, 91, 100, 100, 100, 100, 100, 100, 100];

export default function Demo({ fails = false, clips = 8 }: { fails?: boolean; clips?: number }) {
  const [step, setStep] = useState(0);
  useEffect(() => {
    const timer = setInterval(() => setStep((now) => (now + 1) % RUN.length), 450);
    return () => clearInterval(timer);
  }, []);
  const broken = fails && step > 9;
  return <ClipChain value={broken ? 79 : (RUN[step] ?? 0)} clips={clips} failed={broken} label="Attaching 8 photos" doneLabel="8 photos attached" failedLabel="Connection lost" />;
}
