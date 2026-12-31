import type { PieceMeta } from '../kit/meta.ts';
import { OpticianChoice } from './optician-choice.tsx';

export const meta: PieceMeta = {
  title: 'Optician choice',
  summary: 'Two photos sit before a lens that clicks across, and each time you answer one or two the loser drops out and a new one swings in until one is left.',
  play: 'click',
  mood: 'quiet',
  tags: ['image', 'choose', 'compare', 'vote', 'picker'],
  height: 360,
  film: ['click:Better two', 'wait:900', 'click:Better one', 'wait:900', 'click:Better one'],
};

const COATS = [
  { name: 'Moss green', coat: '#2f6b55', back: '#e4d9c4' },
  { name: 'Signal red', coat: '#cf432f', back: '#d9e4ea' },
  { name: 'Lake blue', coat: '#245b9e', back: '#f0d9a8' },
  { name: 'Amber', coat: '#e09a1f', back: '#2f3a45' },
];

function Coat({ coat, back }: (typeof COATS)[number]) {
  return (
    <svg viewBox="0 0 100 100" aria-hidden="true">
      <path fill={back} d="M0 0h100v100H0z" />
      <path fill={coat} d="M36 26 24 31 13 66l10 3 7-22-2 41h44l-2-41 7 22 10-3-11-35-12-5-14 6z" />
      <path fill={coat} d="M37 27c0-20 26-20 26 0l-13 7z" />
      <path fill="#1d2433" d="M42 25c2-11 14-11 16 0l-8 5z" />
      <path stroke="#fff" strokeOpacity=".7" strokeWidth="1.5" d="M50 33v55M34 70h9M57 70h9" />
    </svg>
  );
}

export default function Demo() {
  return <OpticianChoice question="Which jacket goes on the poster?" choices={COATS.map((item) => ({ name: item.name, picture: <Coat {...item} /> }))} />;
}
