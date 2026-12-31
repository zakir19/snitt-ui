import type { CSSProperties } from 'react';
import { cn } from '@snitt-ui/react/lib/utils';

/**
 * Sheets of paper, one for each shade of the brand colour, with an edge that is
 * cut in blocks: full corners on the outside, tight ones where two meet, the way
 * every control in the library is cut.
 */

const WIDTH = 3200;

/** The same numbers every time, so the server and the browser draw the same edge. */
function dice(seed: number): () => number {
  let state = seed;
  return () => {
    state = (state * 16_807) % 2_147_483_647;
    return state / 2_147_483_647;
  };
}

const STEP = 22;
const FULL = 24;
const TIGHT = 6;

/** The lower edge of a sheet, from left to right: steps, each deeper or less deep than the one before. */
function edgeOf(seed: number, depth: number): string {
  const roll = dice(seed);
  let x = 0;
  let y = 0;
  let path = '';
  while (x < WIDTH) {
    let next = y;
    while (Math.abs(next - y) < STEP * 2) next = STEP + Math.round((roll() * depth) / STEP) * STEP;
    if (x === 0) path += `M0 ${next}`;
    else {
      const isDeeper = next > y;
      const [first, second, way] = isDeeper ? [TIGHT, FULL, 1] : [FULL, TIGHT, -1];
      path += `H${x - first}Q${x} ${y} ${x} ${y + first * way}V${next - second * way}Q${x} ${next} ${x + second} ${next}`;
    }
    y = next;
    x += Math.round(80 + roll() ** 1.6 * 330);
  }
  return `${path}H${WIDTH}`;
}

export interface SheetProps {
  /** Which shade, 0 is the darkest and 9 the lightest. */
  shade: number;
  seed: number;
  /** How far the longest step hangs down, in pixels. */
  depth?: number;
  className?: string;
  style?: CSSProperties;
}

/** One sheet. It fills its box, and its cut edge hangs below it. */
export function Sheet({ shade, seed, depth = 190, className, style }: SheetProps) {
  const edge = edgeOf(seed, depth);
  return (
    <div className={cn('hm-sheet', className)} style={{ '--shade': `var(--s${shade})`, ...style } as CSSProperties}>
      <svg width={WIDTH} height={depth + 80} viewBox={`0 0 ${WIDTH} ${depth + 80}`} aria-hidden="true">
        <path d={`${edge}V-4H0Z`} />
        <path d={edge} className="hm-sheet-edge" />
      </svg>
    </div>
  );
}

/** From dark at the top of the page to daylight below, one shade at a time. The nearest sheet lies on top. */
const HERO = [
  { shade: 1, top: 22, seed: 1207 },
  { shade: 2, top: 31, seed: 48 },
  { shade: 3, top: 40, seed: 7741 },
  { shade: 4, top: 48, seed: 93 },
  { shade: 5, top: 56, seed: 5120 },
  { shade: 6, top: 64, seed: 377 },
  { shade: 7, top: 71, seed: 2204 },
  { shade: 8, top: 78, seed: 6113 },
];

export function HeroSheets() {
  return (
    <div className="hm-sheets" aria-hidden="true">
      {HERO.toReversed().map(({ shade, top, seed }, index) => (
        <Sheet key={shade} shade={shade} seed={seed} style={{ height: `${top}%`, '--far': HERO.length - index } as CSSProperties} />
      ))}
    </div>
  );
}
