import type { PieceMeta } from '../kit/meta.ts';
import { RecordGrooves } from './record-grooves.tsx';

export const meta: PieceMeta = {
  title: 'Record grooves',
  summary: 'Two wedges of light stand still on a turning record and sway once each turn, because the disc is slightly warped.',
  play: 'loop',
  mood: 'quiet',
  tags: ['background', 'record', 'vinyl', 'music', 'light'],
  controls: { rpm: { type: 'range', min: 5, max: 45, step: 1, value: 22 } },
  height: 360,
  bleed: true,
};

export default function Demo({ rpm = 22 }: { rpm?: number }) {
  return <RecordGrooves rpm={rpm} style={{ height: 360 }} />;
}
