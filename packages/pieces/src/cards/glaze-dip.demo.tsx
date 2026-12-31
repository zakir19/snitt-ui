import type { PieceMeta } from '../kit/meta.ts';
import { GlazeDip } from './glaze-dip.tsx';

export const meta: PieceMeta = {
  title: 'Glaze dip',
  summary: 'Choose a colour and the product card is dipped into it, coming up glazed to an uneven tide line with one drip that runs and stops.',
  play: 'click',
  mood: 'loud',
  tags: ['card', 'colour', 'picker', 'product', 'pottery'],
  height: 400,
};

const glazes = [
  { name: 'Cobalt', color: 'var(--sp-1)' },
  { name: 'Iron red', color: 'var(--sp-5)' },
  { name: 'Spruce', color: 'light-dark(oklch(.47 .09 165), oklch(.58 .1 165))' },
  { name: 'Plum', color: 'var(--sp-7)' },
];

export default function Demo() {
  return (
    <GlazeDip
      glazes={glazes}
      art={
        <>
          <path d="M22 26h66v56a14 14 0 0 1-14 14H36a14 14 0 0 1-14-14Z" />
          <path d="M88 40h8a14 14 0 0 1 0 36h-8M22 38h66M40 14c-5-6 5-6 0-12M58 16c-5-6 5-6 0-12" />
        </>
      }
    >
      <strong>Enamel camp mug</strong>
      <span>€18, holds 35 cl</span>
    </GlazeDip>
  );
}
