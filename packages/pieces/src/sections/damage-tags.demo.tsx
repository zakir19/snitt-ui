import type { PieceMeta } from '../kit/meta.ts';
import { DamageTags } from './damage-tags.tsx';

export const meta: PieceMeta = {
  title: 'Damage tags',
  summary: 'A repair price list is a drawing of a jacket. Press what is broken and a ticket ties itself there on a string, swings to rest, and goes on the bill.',
  play: 'click',
  mood: 'quiet',
  film: ['click:Zip', 'wait:900', 'click:Elbow'],
  tags: ['prices', 'repair', 'hotspots', 'estimate', 'service'],
  height: 440,
};

const damages = [
  { name: 'Hood', price: 240, x: 50, y: 17 },
  { name: 'Zip', price: 390, x: 50, y: 55 },
  { name: 'Elbow', price: 180, x: 19, y: 52 },
  { name: 'Pocket', price: 150, x: 66, y: 68 },
];

export default function Demo() {
  return (
    <DamageTags label="Your repair" damages={damages}>
      <svg viewBox="0 0 200 180" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinejoin="round" strokeLinecap="round" aria-hidden="true">
        <g fill="var(--sp-soft)">
          <path d="M72 44 48 54C40 60 32 92 26 132l18 6 12-40v66h88V98l12 40 18-6C168 92 160 60 152 54l-24-10z" />
          <path d="M72 44C70 22 82 12 100 12s30 10 28 32c-8 9-18 13-28 13s-20-4-28-13z" />
          <path d="M82 42c0-13 7-19 18-19s18 6 18 19c-5 6-11 8-18 8s-13-2-18-8z" fill="var(--sp-card)" />
        </g>
        <path d="M100 57v107M97 64h6M97 71h6M97 78h6M97 85h6M97 92h6M97 99h6M97 106h6M97 113h6M97 120h6M97 127h6M97 134h6M97 141h6M97 148h6" strokeWidth="1.6" />
        <path d="M68 116h20v22H68zM112 116h20v22h-20zM56 156h88M56 98V80M144 98V80M31 124l17 5M169 124l-17 5" strokeWidth="1.6" />
      </svg>
    </DamageTags>
  );
}
