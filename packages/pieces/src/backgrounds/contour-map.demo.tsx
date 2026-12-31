import type { PieceMeta } from '../kit/meta.ts';
import { ContourMap } from './contour-map.tsx';

export const meta: PieceMeta = {
  title: 'Contour map',
  summary: 'Height lines drift slowly over a map, and a hill rises under the pointer so the lines close around it.',
  play: 'pointer',
  mood: 'loud',
  tags: ['background', 'shader', 'map', 'lines', 'pointer'],
  controls: {
    hill: { type: 'range', min: 0, max: 1, step: 0.05, value: 0.5 },
    lines: { type: 'range', min: 8, max: 40, step: 1, value: 22 },
    speed: { type: 'range', min: 0, max: 4, step: 0.1, value: 1 },
  },
  height: 360,
  bleed: true,
};

export default function Demo({ hill = 0.5, lines = 22, speed = 1 }: { hill?: number; lines?: number; speed?: number }) {
  return <ContourMap hill={hill} lines={lines} speed={speed} style={{ height: 360 }} />;
}
