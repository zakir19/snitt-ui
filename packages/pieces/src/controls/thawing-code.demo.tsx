import type { PieceMeta } from '../kit/meta.ts';
import { ThawingCode } from './thawing-code.tsx';

export const meta: PieceMeta = {
  title: 'Thawing code',
  summary: 'The boxes for a one-time code are blocks of ice that melt while the code runs out, and a new code freezes them square again.',
  play: 'load',
  mood: 'quiet',
  tags: ['otp', 'code', 'verification', 'countdown', 'ice'],
  controls: { seconds: { type: 'range', min: 10, max: 120, step: 5, value: 20 } },
  height: 240,
};

export default function Demo({ seconds = 20 }: { seconds?: number }) {
  return <ThawingCode key={seconds} label="Code from your email" seconds={seconds} />;
}
