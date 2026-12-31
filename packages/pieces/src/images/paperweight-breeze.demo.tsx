import type { PieceMeta } from '../kit/meta.ts';
import { PaperweightBreeze } from './paperweight-breeze.tsx';

export const meta: PieceMeta = {
  title: 'Paperweight breeze',
  summary: 'A breeze lifts the loose corners of prints on a desk, only the one under the brass weight lies still, and clicking a print moves the weight there.',
  play: 'click',
  mood: 'quiet',
  tags: ['image', 'gallery', 'select', 'paper', 'wind'],
  height: 470,
  film: ['click:Put the weight on Kvikkjokk', 'wait:900', 'click:Put the weight on Abisko'],
};

const PLACES = [
  { name: 'Sarek', sky: '#f2b98a', far: '#8d5a6b', near: '#3c3a52' },
  { name: 'Abisko', sky: '#9fd0ea', far: '#5b8bb0', near: '#1f5c4d' },
  { name: 'Kvikkjokk', sky: '#e9dfa8', far: '#7d9a5a', near: '#3d5b34' },
];

function Land({ name, sky, far, near }: (typeof PLACES)[number]) {
  return (
    <svg viewBox="0 0 140 150" preserveAspectRatio="xMidYMid slice" role="img" aria-label={`Hills at ${name}`}>
      <path fill={sky} d="M0 0h140v150H0z" />
      <circle cx="98" cy="38" r="17" fill="#fff6d8" />
      <path fill={far} d="M0 100 40 48l30 40 24-28 46 52v38H0z" />
      <path fill={near} d="M0 112c36-22 70 16 140-6v44H0z" />
    </svg>
  );
}

export default function Demo() {
  return <PaperweightBreeze prints={PLACES.map((place) => ({ name: place.name, picture: <Land {...place} /> }))} />;
}
