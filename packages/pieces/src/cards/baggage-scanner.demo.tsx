import type { PieceMeta } from '../kit/meta.ts';
import { BaggageScanner } from './baggage-scanner.tsx';

export const meta: PieceMeta = {
  title: 'Baggage scanner',
  summary: 'Drag a parcel through a scanner arch and the part inside it turns see-through, showing the outline of everything packed there.',
  play: 'drag',
  mood: 'loud',
  tags: ['card', 'x-ray', 'drag', 'parcel', 'reveal'],
  height: 320,
};

const things = [
  { name: 'Boot', at: 78, kind: 'cloth', path: 'M58 44h20v34l13 8c5 3 5 12-2 12H58ZM58 89h35M64 50l9 7m-9 2 9 7m-9 2 9 7' },
  { name: 'Thermos', at: 54, kind: 'metal', path: 'M44 34c0-7 4-8 4-12V12h12v10c0 4 4 5 4 12v76a4 4 0 0 1-4 4H48a4 4 0 0 1-4-4ZM44 46h20M44 96h20M48 17h12' },
  { name: 'Wool socks', at: 24, kind: 'other', path: 'M8 66h19v26l10 12c6 8-4 19-14 12L8 100ZM8 74h19M8 80h19M12 108l12-8' },
  { name: 'Carabiner', at: 22, kind: 'metal', path: 'M17 14c11-6 24 4 21 17l-7 19c-4 9-18 9-20-1l-4-19c-1-7 4-13 10-16ZM18 21c7-4 15 2 13 10l-6 16c-2 5-8 5-9-1l-3-15c0-4 2-8 5-10ZM31 26l-4 17' },
] as const;

export default function Demo() {
  return (
    <BaggageScanner things={things}>
      <b>No. 4471</b>
      Maja L.
      <br />
      Uppsala
    </BaggageScanner>
  );
}
