import type { PieceMeta } from '../kit/meta.ts';
import { EchoSounder } from './echo-sounder.tsx';

export const meta: PieceMeta = {
  title: 'Echo sounder',
  summary: 'A stylus prints the seabed as the paper creeps past: rock as a thin sharp band, mud as a thick grainy one, fish as arches.',
  play: 'loop',
  mood: 'quiet',
  tags: ['background', 'sea', 'chart', 'sonar', 'fish'],
  controls: {
    speed: { type: 'range', min: 8, max: 90, step: 2, value: 34 },
    fish: { type: 'range', min: 0, max: 1, step: 0.1, value: 1 },
  },
  height: 360,
  bleed: true,
};

export default function Demo({ speed = 34, fish = 1 }: { speed?: number; fish?: number }) {
  return <EchoSounder speed={speed} fish={fish} style={{ height: 360 }} />;
}
