import type { PieceMeta } from '../kit/meta.ts';
import { AgeingRail } from './ageing-rail.tsx';

export const meta: PieceMeta = {
  title: 'Ageing rail',
  summary: 'Open orders creep along a kitchen rail as they age, and each one served drops straight down into a histogram of waiting times.',
  play: 'loop',
  mood: 'quiet',
  tags: ['chart', 'histogram', 'live', 'queue', 'kitchen'],
  height: 380,
};

export default function Demo() {
  return (
    <div style={{ width: '100%', maxWidth: 520 }}>
      <AgeingRail label="Café orders at the shop" />
    </div>
  );
}
