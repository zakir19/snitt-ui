import type { PieceMeta } from '../kit/meta.ts';
import { HummedLine } from './hummed-line.tsx';

export const meta: PieceMeta = {
  title: 'Hummed line',
  summary: 'Press play and a bead sings along the line, higher for more, while the string hums behind it. Arrow keys sound one point at a time.',
  play: 'click',
  mood: 'loud',
  tags: ['chart', 'line', 'sound', 'sonification', 'trend'],
  height: 390,
};

const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const jackets = [412, 368, 290, 214, 172, 126, 108, 164, 286, 394, 512, 604].map((value, index) => ({ name: months[index] ?? '', value }));

export default function Demo() {
  return (
    <div style={{ width: '100%', maxWidth: 540 }}>
      <HummedLine label="Rain jackets sold per month in 2026" data={jackets} unit="jackets" />
    </div>
  );
}
