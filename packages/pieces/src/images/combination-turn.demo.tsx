import type { PieceMeta } from '../kit/meta.ts';
import { CombinationTurn } from './combination-turn.tsx';

export const meta: PieceMeta = {
  title: 'Combination turn',
  summary: 'A round picture is cut into rings that sit out of line, you turn each until it clicks, and the last one to line up pops the picture forward like an opened lock.',
  play: 'drag',
  mood: 'loud',
  tags: ['image', 'puzzle', 'dial', 'rings', 'unlock'],
  height: 390,
  film: ['focus:Outer ring', 'press:ArrowRight', 'press:ArrowRight', 'focus:Middle ring', 'press:ArrowLeft', 'press:ArrowLeft', 'focus:Centre', 'press:ArrowRight', 'press:ArrowRight', 'press:ArrowRight'],
};

function Lighthouse() {
  return (
    <svg viewBox="0 0 268 268" preserveAspectRatio="xMidYMid slice">
      <path fill="#f6b26b" d="M0 0h268v268H0z" />
      <circle cx="194" cy="76" r="34" fill="#fff0b3" />
      <path stroke="#fff0b3" strokeWidth="6" strokeLinecap="round" d="M20 40h62M44 58h66M196 132h52M14 112h44" />
      <path fill="#1d6a86" d="M0 170h268v98H0z" />
      <path stroke="#bfe6ef" strokeWidth="4" strokeLinecap="round" d="M20 196h40M188 186h56M44 232h62M170 246h46M110 212h20" />
      <path fill="#2b3a3f" d="M48 224c30-42 72-50 104-34 30-4 56 14 68 34v44H48z" />
      <path fill="#fff" d="M112 82h44l10 112h-64z" />
      <path fill="#d9432f" d="M109 112h50l2 22h-54zM105 156h58l2 22h-62z" />
      <path fill="#1d2433" d="M108 82h52v-8h-52zM118 50h32v24h-32zM112 52l22-24 22 24z" />
      <path fill="#ffd23e" d="M124 56h20v18h-20z" />
      <path stroke="#1d2433" strokeWidth="5" fill="none" d="M26 92q10-9 20 0 10-9 20 0M58 128q8-7 16 0 8-7 16 0" />
    </svg>
  );
}

export default function Demo() {
  return (
    <CombinationTurn label="A striped lighthouse on a rock at sunset">
      <Lighthouse />
    </CombinationTurn>
  );
}
