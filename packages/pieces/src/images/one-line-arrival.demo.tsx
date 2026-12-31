import type { PieceMeta } from '../kit/meta.ts';
import { OneLineArrival } from './one-line-arrival.tsx';

export const meta: PieceMeta = {
  title: 'One line arrival',
  summary: 'While the product photo arrives, a single unbroken pencil line draws the boot, and colour then soaks outward from the line until the photo is whole.',
  play: 'load',
  mood: 'quiet',
  tags: ['image', 'loading', 'drawing', 'product', 'reveal'],
  height: 360,
};

const upper = 'M70 244C66 200 90 164 84 120C82 100 86 94 92 88C116 100 150 96 170 78C178 108 180 142 196 166C224 190 292 200 298 238C300 248 300 254 296 258C230 250 140 262 70 244Z';
const line = [
  'M14 282C36 282 52 280 66 272C60 262 62 250 70 244C66 200 90 164 84 120C82 100 86 94 92 88C116 100 150 96 170 78C178 108 180 142 196 166',
  'L160 152c-26-6-30-30-12-30s18 20 12 30c2-24 30-36 34-20s-18 22-34 20L206 188L172 180L224 204C250 204 292 214 298 238C300 248 300 254 296 258C230 250 140 262 70 244C62 250 60 262 66 272',
  'L96 282L112 272L132 283L150 272L172 283L190 272L212 283L230 272L254 283L290 272C300 268 302 262 296 258C300 276 300 282 310 282',
].join('');

export default function Demo() {
  return (
    <OneLineArrival path={line} label="A brown leather hiking boot with red laces">
      <path fill="#cfdcc9" d="M0 0h320v320H0z" />
      <path fill="#b4c6ad" d="M0 262h320v58H0z" />
      <ellipse cx="182" cy="284" rx="132" ry="9" fill="#7f9478" />
      <path fill="#9a5429" d={upper} />
      <path fill="#b96c35" d="M230 196c36 8 66 20 68 42 2 10 0 16-2 20-30-3-62-3-90-2 0-30 8-50 24-60z" />
      <path fill="#6d3616" d="M70 244c-3-34 8-56 12-80 24 24 42 48 48 90z" />
      <path fill="#e8d5b0" d="M84 120c-2-20 2-26 8-32 24 12 58 8 78-10 4 12 6 22 7 32-30 16-66 20-93 10z" />
      <path fill="#2e241d" d="M70 244c70 18 160 6 226 14 6 4 4 10-6 14l-36 11-24-11-18 11-22-11-22 11-18-11-22 11-20-11-16 10-30-10c-6-10-4-22 8-28z" />
      <path fill="none" stroke="#c23b2a" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" d="M196 166 160 152l46 36-34-8 52 24M160 152c-26-6-30-30-12-30s18 20 12 30c2-24 30-36 34-20s-18 22-34 20" />
      <path fill="none" stroke="#f0c98a" strokeWidth="2" strokeDasharray="5 5" d="M92 240c-2-30 12-60 8-108M216 250c2-28 12-44 30-50" />
    </OneLineArrival>
  );
}
