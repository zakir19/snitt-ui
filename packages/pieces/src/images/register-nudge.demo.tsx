import type { PieceMeta } from '../kit/meta.ts';
import { RegisterNudge } from './register-nudge.tsx';

export const meta: PieceMeta = {
  title: 'Register nudge',
  summary: 'The picture is printed one ink plate at a time, each slightly off, and the plates then nudge into register until the corner crosses meet.',
  play: 'load',
  mood: 'quiet',
  tags: ['image', 'loading', 'print', 'colour', 'reveal'],
  height: 480,
};

function Poster() {
  return (
    <svg viewBox="0 0 272 357" preserveAspectRatio="xMidYMid slice">
      <path fill="#f4e3bd" d="M0 0h272v357H0z" />
      <circle cx="186" cy="92" r="52" fill="#f0642d" />
      <path fill="#5b8bb0" d="M0 214 76 108l50 66 40-50 106 136v30H0z" />
      <path fill="#f9f4e6" d="M76 108l-27 38 18-6 10 14 12-15 14 9zM166 124l-21 27 15-4 8 12 12-12 13 5z" />
      <path fill="#1f5c4d" d="M0 250c60-42 120 18 190-12 36-16 62-10 82-2v121H0z" />
      <path fill="#e8a02c" d="M92 299l42-62 42 62z" />
      <path fill="#7d3a16" d="M134 255l-14 44h28z" />
      <path fill="#17392f" d="M28 250l20-56 20 56zM52 262l15-42 15 42zM220 250l18-52 18 52z" />
      <path fill="#1d2433" d="M20 308h232v34H20z" />
      <text x="136" y="331" textAnchor="middle" fontSize="19" fontWeight="700" fill="#f9f4e6">Nordlund autumn</text>
    </svg>
  );
}

export default function Demo() {
  return (
    <RegisterNudge label="Autumn poster: an orange tent below two peaks and a low red sun">
      <Poster />
    </RegisterNudge>
  );
}
