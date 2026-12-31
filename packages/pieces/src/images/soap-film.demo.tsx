import type { PieceMeta } from '../kit/meta.ts';
import { SoapFilm } from './soap-film.tsx';

export const meta: PieceMeta = {
  title: 'Soap film',
  summary: 'Click the picture and it bursts like a soap film from that point, the rim racing outward and shedding droplets over the next picture.',
  play: 'click',
  mood: 'loud',
  tags: ['image', 'gallery', 'bubble', 'burst', 'transition'],
  height: 450,
};

const SEASONS = [
  { name: 'Shell jacket, for spring rain', sky: '#9ad4c8', hill: '#2f7d5c', coat: '#f2b32c', sun: '#fff2b0' },
  { name: 'Wool jumper, for autumn walks', sky: '#f4b183', hill: '#8a3b25', coat: '#245b9e', sun: '#ffe0a0' },
  { name: 'Down parka, for winter nights', sky: '#26315c', hill: '#dfe7f2', coat: '#d9432f', sun: '#f4f1e0' },
];

function Scene({ name, sky, hill, coat, sun }: (typeof SEASONS)[number]) {
  return (
    <svg viewBox="0 0 320 400" preserveAspectRatio="xMidYMid slice" role="img" aria-label={name}>
      <path fill={sky} d="M0 0h320v400H0z" />
      <circle cx="240" cy="82" r="38" fill={sun} />
      <path fill={hill} opacity=".55" d="M0 250 90 150l80 80 60-50 90 80v140H0z" />
      <path fill={hill} d="M0 300c80-44 190-36 320 4v96H0z" />
      <path fill={coat} d="M126 182l-30 14-24 92 24 7 16-52-4 101h104l-4-101 16 52 24-7-24-92-30-14-34 12z" />
      <path fill={coat} d="M128 184c0-48 64-48 64 0l-32 16z" />
      <path fill="#1d2433" d="M139 178c4-28 38-28 42 0l-21 13z" />
      <path stroke="#1d2433" strokeWidth="3" d="M160 196v146M118 302h30M172 302h30" />
    </svg>
  );
}

export default function Demo() {
  return <SoapFilm pictures={SEASONS.map((season) => ({ name: season.name, picture: <Scene {...season} /> }))} />;
}
