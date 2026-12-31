import type { PieceMeta } from '../kit/meta.ts';
import { GuessFirst } from './guess-first.tsx';

export const meta: PieceMeta = {
  title: 'Guess first',
  summary: 'Half the line is shown and you draw the rest in pencil, and letting go unrolls the real figures over your guess and shades the gap.',
  play: 'drag',
  mood: 'loud',
  tags: ['chart', 'quiz', 'line', 'draw', 'story'],
  height: 360,
};

const sales = [
  ['Jan', 410], ['Feb', 380], ['Mar', 350], ['Apr', 300], ['May', 260], ['Jun', 230],
  ['Jul', 210], ['Aug', 290], ['Sep', 480], ['Oct', 720], ['Nov', 1140], ['Dec', 1310],
].map(([name, value]) => ({ name: String(name), value: Number(value) }));

export default function Demo() {
  return (
    <div style={{ width: '100%', maxWidth: 520 }}>
      <GuessFirst label="Down jackets sold per month" data={sales} shown={6} unit="jackets" />
    </div>
  );
}
