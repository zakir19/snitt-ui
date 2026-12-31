import type { PieceMeta } from '../kit/meta.ts';
import { BarkGalleries } from './bark-galleries.tsx';

export const meta: PieceMeta = {
  title: 'Bark galleries',
  summary: 'A beetle bores one straight tunnel under the bark, and its young eat outward in winding paths that widen and never cross.',
  play: 'load',
  mood: 'quiet',
  tags: ['background', 'shader', 'forest', 'growth', 'wood'],
  controls: {
    tracks: { type: 'range', min: 5, max: 18, step: 1, value: 11 },
    seed: { type: 'range', min: 1, max: 20, step: 1, value: 4 },
    speed: { type: 'range', min: 0.2, max: 3, step: 0.1, value: 1 },
  },
  height: 360,
  bleed: true,
};

export default function Demo({ tracks = 11, seed = 4, speed = 1 }: { tracks?: number; seed?: number; speed?: number }) {
  return <BarkGalleries key={`${tracks}-${seed}-${speed}`} tracks={tracks} seed={seed} speed={speed} style={{ height: 360 }} />;
}
