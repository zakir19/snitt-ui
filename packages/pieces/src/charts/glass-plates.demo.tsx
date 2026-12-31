import type { PieceMeta } from '../kit/meta.ts';
import { GlassPlates } from './glass-plates.tsx';

export const meta: PieceMeta = {
  title: 'Glass plates',
  summary: 'Years lie over each other on plates of glass, and tilting the stack fans them apart so each has a baseline of its own.',
  play: 'pointer',
  mood: 'quiet',
  tags: ['chart', 'line', 'years', 'compare', 'layers'],
  height: 470,
};

const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const years = [
  { name: '2023', values: [52, 47, 38, 29, 21, 18, 22, 27, 35, 46, 61, 74] },
  { name: '2024', values: [58, 49, 44, 30, 26, 20, 21, 33, 41, 55, 66, 83] },
  { name: '2025', values: [61, 58, 40, 34, 24, 23, 29, 31, 47, 57, 78, 91] },
  { name: '2026', values: [70, 60, 51, 36, 31, 25, 27, 40, 49, 68, 82, 96] },
];

export default function Demo() {
  return (
    <div style={{ width: '100%', maxWidth: 480 }}>
      <GlassPlates label="Parcels sent, hundreds" years={years} steps={months} />
    </div>
  );
}
