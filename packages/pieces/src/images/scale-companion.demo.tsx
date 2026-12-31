import type { PieceMeta } from '../kit/meta.ts';
import { ScaleCompanion } from './scale-companion.tsx';

export const meta: PieceMeta = {
  title: 'Scale companion',
  summary: 'Pick a bottle, a hand or a person and its drawing slides in beside the product at true scale, while the product eases back to make room.',
  play: 'click',
  mood: 'quiet',
  tags: ['product', 'size', 'scale', 'compare', 'image'],
  height: 400,
  film: ['click:Bottle', 'wait:900', 'click:Hand', 'wait:900', 'click:Person'],
};

function Pack() {
  return (
    <svg viewBox="0 0 300 450" preserveAspectRatio="none">
      <path fill="none" stroke="#1d3b32" strokeWidth="18" d="M108 46c0-52 84-52 84 0" />
      <path fill="#2f6b55" d="M20 150C20 62 80 30 150 30s130 32 130 120v270c0 18-12 30-30 30H50c-18 0-30-12-30-30z" />
      <path fill="#265846" d="M0 270c0-14 8-22 20-22v164C8 412 0 404 0 390zM300 270c0-14-8-22-20-22v164c12 0 20-8 20-22z" />
      <path fill="#1d3b32" d="M20 150c20-70 70-100 130-100s110 30 130 100c-60 34-200 34-260 0z" />
      <path fill="#3b7d65" d="M58 262h184v142c0 12-8 20-20 20H78c-12 0-20-8-20-20z" />
      <path fill="none" stroke="#e9b44c" strokeWidth="9" d="M74 290h152" />
      <path fill="#e9b44c" d="M132 150h36v50h-36z" />
      <path fill="none" stroke="#1d3b32" strokeWidth="10" d="M150 178v-66" />
    </svg>
  );
}

export default function Demo() {
  return (
    <ScaleCompanion name="Day pack" width={30} height={45}>
      <Pack />
    </ScaleCompanion>
  );
}
