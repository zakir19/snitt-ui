import type { PieceMeta } from '../kit/meta.ts';
import { noise } from '../kit/random.ts';
import { DrumRecorder } from './drum-recorder.tsx';

export const meta: PieceMeta = {
  title: 'Drum recorder',
  summary: 'A pen traces the live value onto a turning drum, and spinning the drum back brings earlier days curving round from behind.',
  play: 'drag',
  mood: 'loud',
  tags: ['chart', 'live', 'history', 'drum', 'instrument'],
  height: 400,
};

// Quiet nights, a peak at lunch and another in the evening.
const visitors = (hour: number): number => {
  const day = hour % 24;
  const swing = 130 * Math.exp(-(((day - 12.5) / 3.2) ** 2)) + 190 * Math.exp(-(((day - 20) / 2.4) ** 2));
  return 55 + swing * (0.7 + noise(hour / 24, 4) * 0.6) + (noise(hour / 1.6, 9) - 0.5) * 60;
};

export default function Demo() {
  return (
    <div style={{ width: '100%', maxWidth: 520 }}>
      <DrumRecorder label="Visitors in the web shop" unit="visitors" value={visitors} max={400} now={24 * 11 + 21} />
    </div>
  );
}
