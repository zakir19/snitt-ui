import type { PieceMeta } from '../kit/meta.ts';
import { WaxResist } from './wax-resist.tsx';

export const meta: PieceMeta = {
  title: 'Wax resist',
  summary: 'Dye creeps across a cloth, stops dead at lines of wax nobody could see, and then seeps into the hairline cracks.',
  play: 'load',
  mood: 'loud',
  tags: ['background', 'batik', 'dye', 'pattern', 'textile'],
  controls: {
    color: { type: 'color', value: '#1f3f8f' },
    repeat: { type: 'range', min: 2, max: 6, step: 0.2, value: 3.4 },
  },
  height: 360,
  bleed: true,
};

export default function Demo({ color, repeat = 3.4 }: { color?: string; repeat?: number }) {
  return <WaxResist key={`${color}${repeat}`} color={color} repeat={repeat} style={{ height: 360 }} />;
}
