import type { PieceMeta } from '../kit/meta.ts';
import { LiftFlaps, type Flap } from './lift-flaps.tsx';

export const meta: PieceMeta = {
  title: 'Lift flaps',
  summary: 'Flaps cut into a jacket photo at the collar, pocket and hem lift on their hinges to show what is underneath.',
  play: 'click',
  mood: 'quiet',
  tags: ['image', 'product', 'details', 'flaps', 'reveal'],
  height: 500,
  film: ['click:Chest pocket', 'wait:900', 'click:Hem', 'wait:900', 'click:Collar'],
};

const flaps: readonly Flap[] = [
  { label: 'Collar', note: 'A rolled hood hides in the collar, with its own drawcord.', area: [33, 9, 34, 16], radius: '10px 10px 18px 18px' },
  { label: 'Chest pocket', note: 'The pocket holds a whistle and a card with the repair number.', area: [53, 37, 24, 21] },
  { label: 'Hem', note: 'Inside the hem, taped seams and a drawcord you can pull with gloves on.', area: [23, 71, 30, 17] },
];

const body = 'M118 66 86 80 56 120 30 292l40 10 25-112-4 180h138l-4-180 25 112 40-10-26-172-30-40-32-14z';

function Jacket() {
  return (
    <svg viewBox="0 0 320 400" role="img" aria-label="A green shell jacket on a sand background">
      <path fill="#e4d9c4" d="M0 0h320v400H0z" />
      <ellipse cx="160" cy="376" rx="100" ry="8" fill="#c9bb9f" />
      <path fill="#2f6b55" d={body} />
      <path fill="#265846" d="M95 190l-25 112-40-10 7-46zM225 190l25 112 40-10-7-46z" />
      <path fill="#3b7d65" d="M118 66c8-34 76-34 84 0l-10 30h-64z" />
      <path fill="#1f4a3b" d="M130 68c10-18 50-18 60 0l-30 28z" />
      <path stroke="#e9b44c" strokeWidth="4" d="M160 96v274" />
      <path fill="none" stroke="#8fc2ab" strokeWidth="1.5" strokeDasharray="4 4" d="M96 130c30 14 98 14 128 0M95 342h130" />
      <path fill="#265846" d="M174 152h68v80h-68zM78 290h80v62H78z" opacity=".55" />
      <circle cx="160" cy="112" r="6" fill="#e9b44c" />
    </svg>
  );
}

function Inside() {
  return (
    <svg viewBox="0 0 320 400" role="img" aria-label="Inside the jacket">
      <path fill="#f0e4c9" d="M0 0h320v400H0z" />
      {/* The hood, rolled up inside the collar. */}
      <path fill="#e9b44c" d="M106 36h108v64H106z" />
      <path fill="none" stroke="#9c6b14" strokeWidth="3" d="M112 56c32 16 64 16 96 0M112 70c32 16 64 16 96 0" />
      <path fill="#2f6b55" d="M106 82h108v18H106z" />
      {/* The pocket: a whistle and the repair card. */}
      <path fill="#d8cfbb" d="M170 148h76v84h-76z" />
      <g transform="rotate(-9 196 195)">
        <path fill="#fff" stroke="#555" strokeWidth="1.5" d="M177 164h38v54h-38z" />
        <path stroke="#2f6b55" strokeWidth="3" d="M183 176h26M183 186h26M183 196h16" />
      </g>
      <path fill="#d9482f" d="M214 184h26a11 11 0 1 1-8 19l-4-6h-14z" />
      <circle cx="234" cy="193" r="3.500" fill="#7d2416" />
      {/* The hem: taped seams and a cord. */}
      <path fill="#cfd9d3" d="M70 284h104v70H70z" />
      <path stroke="#8a9b93" strokeWidth="9" d="M70 306h104M112 284v70" />
      <path fill="none" stroke="#d9482f" strokeWidth="5" d="M72 332c30-9 66 12 100-2" />
      <rect x="126" y="322" width="17" height="22" rx="5" fill="#26231d" />
    </svg>
  );
}

export default function Demo() {
  return <LiftFlaps inside={<Inside />} flaps={flaps}><Jacket /></LiftFlaps>;
}
