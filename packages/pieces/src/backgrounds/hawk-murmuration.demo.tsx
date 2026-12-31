import type { PieceMeta } from '../kit/meta.ts';
import { HawkMurmuration } from './hawk-murmuration.tsx';

export const meta: PieceMeta = {
  title: 'Hawk murmuration',
  summary: 'A cloud of starlings folds and darkens as waves run through it, and tears open around the pointer as if it were a hawk.',
  play: 'pointer',
  mood: 'loud',
  tags: ['background', 'canvas', 'birds', 'flock', 'pointer'],
  controls: { color: { type: 'color', value: '#171a2b' } },
  height: 360,
  bleed: true,
};

export default function Demo({ color = '#171a2b' }: { color?: string }) {
  return <HawkMurmuration color={color} style={{ height: 360 }} />;
}
