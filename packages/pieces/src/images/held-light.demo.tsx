import type { PieceMeta } from '../kit/meta.ts';
import { HeldLight } from './held-light.tsx';

export const meta: PieceMeta = {
  title: 'Held to light',
  summary: 'Hold the print and a lamp comes on behind it, the pencil note on its back shows through mirrored, and a readable copy sets itself below.',
  play: 'press',
  mood: 'quiet',
  tags: ['image', 'note', 'hold', 'light', 'photo'],
  height: 440,
  film: ['down:Hold to the light', 'wait:900', 'wait:1100', 'up'],
};

function Summit() {
  return (
    <svg viewBox="0 0 200 250" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Two walkers on a summit at dusk">
      <path fill="#f3b183" d="M0 0h200v250H0z" />
      <circle cx="142" cy="66" r="26" fill="#fff0bd" />
      <path fill="#7d5b7a" d="M0 150 50 92l40 46 36-32 74 60v84H0z" />
      <path fill="#2e3550" d="M0 250v-60c30-6 52-40 86-44s72 46 114 52v52z" />
      <path stroke="#14182a" strokeWidth="5" strokeLinecap="round" fill="none" d="M76 146l4-20 7 20M80 126v-6M100 148l4-24 8 24M104 124v-5M80 130l15 4 9-3" />
      <circle cx="80" cy="114" r="5" fill="#d9432f" />
      <circle cx="104" cy="112" r="5" fill="#f2b32c" />
    </svg>
  );
}

export default function Demo() {
  return (
    <HeldLight note="Kebnekaise, July. Noor got there first. Again.">
      <Summit />
    </HeldLight>
  );
}
