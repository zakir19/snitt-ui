import type { PieceMeta } from '../kit/meta.ts';
import { ReedField } from './reed-field.tsx';

export const meta: PieceMeta = {
  title: 'Reed field',
  summary: 'Three rows of reeds sway in gusts of wind, bend away from the pointer and swing back when it has passed.',
  play: 'pointer',
  mood: 'loud',
  tags: ['background', 'canvas', 'nature', 'wind', 'pointer'],
  controls: { wind: { type: 'range', min: 0, max: 2.5, step: 0.1, value: 1 } },
  height: 320,
  bleed: true,
};

export default function Demo({ wind = 1 }: { wind?: number }) {
  return <ReedField wind={wind} style={{ height: 320 }} />;
}
