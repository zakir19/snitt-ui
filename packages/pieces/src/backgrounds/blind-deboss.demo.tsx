import type { PieceMeta } from '../kit/meta.ts';
import { BlindDeboss } from './blind-deboss.tsx';

export const meta: PieceMeta = {
  title: 'Blind deboss',
  summary: 'Press and hold, and a die sinks into thick cotton paper without ink, crushing the fibres flat while light catches one edge.',
  play: 'press',
  mood: 'quiet',
  tags: ['background', 'paper', 'emboss', 'press', 'print'],
  controls: { size: { type: 'range', min: 0.2, max: 0.42, step: 0.01, value: 0.31 } },
  height: 360,
  bleed: true,
};

export default function Demo({ size = 0.31 }: { size?: number }) {
  return <BlindDeboss size={size} style={{ height: 360 }} />;
}
