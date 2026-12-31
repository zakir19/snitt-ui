import type { PieceMeta } from '../kit/meta.ts';
import { ShadowAhead } from './shadow-ahead.tsx';

export const meta: PieceMeta = {
  title: 'Shadow ahead',
  summary: 'The usage meter throws a long shadow to where you will be at reset, and the shadow climbs the limit post when you head over.',
  play: 'drag',
  mood: 'quiet',
  tags: ['usage', 'quota', 'forecast', 'meter', 'storage'],
  controls: { used: { type: 'range', min: 5, max: 95, step: 1, value: 56 } },
  height: 300,
};

export default function Demo({ used = 56 }: { used?: number }) {
  return <ShadowAhead label="Product photo storage" used={used} limit={100} unit="GB" day={18} days={30} />;
}
