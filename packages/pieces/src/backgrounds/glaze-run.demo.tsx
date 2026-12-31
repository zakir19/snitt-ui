import type { PieceMeta } from '../kit/meta.ts';
import { GlazeRun } from './glaze-run.tsx';

export const meta: PieceMeta = {
  title: 'Glaze run',
  summary: 'A dark glaze slides down a pale pot, breaks to rust over the raised rings and stops in fat, rounded drips.',
  play: 'load',
  mood: 'loud',
  tags: ['background', 'pottery', 'glaze', 'drip', 'craft'],
  controls: {
    color: { type: 'color', value: '#1b2f55' },
    run: { type: 'range', min: 0.5, max: 1.5, step: 0.1, value: 1 },
  },
  height: 360,
  bleed: true,
};

export default function Demo({ color = '#1b2f55', run = 1 }: { color?: string; run?: number }) {
  return <GlazeRun key={`${color}${run}`} color={color} run={run} style={{ height: 360 }} />;
}
