'use client';

import { cn } from '@snitt-ui/react/lib/utils';

export type Scene = 'lost' | 'offline' | 'locked' | 'works';

/** One piece: where it is in the box, how big, and which corners are round. */
interface Piece {
  x: number;
  y: number;
  /** Width and height as a share of one tile. */
  sx: number;
  sy: number;
  turn: number;
  /** Visible radius of each corner, clockwise from the top left. */
  round: [number, number, number, number];
  fill: string;
  hidden?: boolean;
}

const TILE = 44;
const STEP = 47;
const OUTER = 14;
const CUT = 3;
const LEFT = (240 - (STEP * 2 + TILE)) / 2;
const TOP = 62;

type Cell = readonly [column: number, row: number];
const GRID: Cell[] = [0, 1, 2].flatMap((row) => [0, 1, 2].map((column): Cell => [column, row]));

/** A piece in its place in a block. A corner is round only where the block ends both ways. */
function seated([column, row]: Cell, block: readonly Cell[], fill = 'bg-block'): Piece {
  const has = (c: number, r: number): boolean => block.some(([x, y]) => x === c && y === r);
  const corner = (dx: number, dy: number): number => (has(column + dx, row) || has(column, row + dy) ? CUT : OUTER);
  return {
    x: LEFT + column * STEP,
    y: TOP + row * STEP,
    sx: 1,
    sy: 1,
    turn: 0,
    round: [corner(-1, -1), corner(1, -1), corner(1, 1), corner(-1, 1)],
    fill,
  };
}

/** A piece that has come away from the block. It is round all over. */
const loose = (piece: Piece, x: number, y: number, turn: number, fill = 'bg-input'): Piece => ({
  ...piece,
  x: piece.x + x,
  y: piece.y + y,
  turn,
  round: [OUTER, OUTER, OUTER, OUTER],
  fill,
});

const keyhole = (turn: number, hidden: boolean): Piece => ({
  x: LEFT + STEP,
  y: TOP + STEP * 1.5,
  sx: 0.28,
  sy: 0.8,
  turn,
  round: [6, 6, 6, 6],
  fill: 'bg-foreground',
  hidden,
});

/**
 * The same ten pieces make every drawing, so changing the page moves them.
 * `step` is how far the way out has got: 0 is untouched.
 */
function arrange(scene: Scene, step: number): Piece[] {
  // A page with one corner gone astray. On the way out it goes back.
  if (scene === 'lost') {
    const whole = step > 0;
    const block = whole ? GRID : GRID.filter(([c, r]) => c !== 2 || r !== 0);
    const pieces = GRID.map((cell) =>
      !whole && cell[0] === 2 && cell[1] === 0 ? loose(seated(cell, GRID), 34, -26, 18) : seated(cell, block),
    );
    return [...pieces, keyhole(0, true)];
  }

  // Broken along a step. Back online, the halves meet.
  if (scene === 'offline') {
    const first = (c: number, r: number): boolean => c === 0 || (c === 1 && r === 0);
    const pieces = GRID.map(([c, r]) => {
      if (step > 0) return seated([c, r], GRID, 'bg-success-edge');
      const near = first(c, r);
      const piece = seated(
        [c, r],
        GRID.filter(([x, y]) => first(x, y) === near),
        near ? 'bg-block' : 'bg-input',
      );
      return { ...piece, x: piece.x + (near ? -18 : 18), y: piece.y + (near ? -9 : 9) };
    });
    return [...pieces, keyhole(0, true)];
  }

  // A padlock: a body of six, a shackle of three and the slot for the key.
  if (scene === 'locked') {
    const body = GRID.filter(([, r]) => r > 0);
    const [left, bar, right] = [0, 1, 2].map((column) => seated([column, 0], GRID, 'bg-input'));
    const shackle: Piece[] = [
      { ...left!, x: left!.x + 14, sx: 0.4, round: [CUT, CUT, CUT, CUT] },
      { ...bar!, y: bar!.y - 34, sx: 1.91, sy: 0.4, round: [OUTER, OUTER, CUT, CUT] },
      { ...right!, x: right!.x - 14, sx: 0.4, round: [CUT, CUT, CUT, CUT] },
    ];
    return [...shackle, ...body.map((cell) => seated(cell, body)), keyhole(step > 0 ? 45 : 0, false)];
  }

  // A block being put back together, one piece for every look.
  const waiting: [cell: number, x: number, y: number, turn: number][] = [
    [5, 46, -30, 14],
    [0, -26, -24, -12],
    [1, -3, -46, 7],
    [2, 40, -52, -9],
  ];
  const up = waiting.slice(step);
  const block = GRID.filter((_, index) => !up.some(([cell]) => cell === index));
  const pieces = GRID.map((cell, index) => {
    const away = up.find(([at]) => at === index);
    return away ? loose(seated(cell, GRID), away[1], away[2], away[3]) : seated(cell, block);
  });
  return [...pieces, keyhole(0, true)];
}

/** A drawing made of cut pieces. It is decoration: the text says what happened. */
export function Drawing({ scene, step, className }: { scene: Scene; step: number; className?: string }) {
  return (
    // A drawing is not text, so it is not mirrored for right to left.
    <div dir="ltr" aria-hidden="true" data-scene={scene} className={cn('relative h-52 w-60', className)}>
      {arrange(scene, step).map(({ x, y, sx, sy, turn, round, fill, hidden }, index) => (
        <div
          key={index}
          className={cn(
            'absolute top-0 left-0 border border-transparent forced-colors:border-[CanvasText]', // lint-ok: logical - the drawing keeps its sides
            '[transition:translate_var(--spring-move),scale_var(--spring-move),rotate_var(--spring-move),border-radius_var(--spring-loose),background-color_200ms,opacity_160ms]',
            'motion-reduce:[transition:background-color_200ms,opacity_160ms]',
            fill,
            hidden && 'opacity-0',
          )}
          style={{
            width: TILE,
            height: TILE,
            translate: `${x}px ${y}px`,
            scale: `${sx} ${sy}`,
            rotate: `${turn}deg`,
            // Divided by the scale, so a stretched piece still has round corners.
            borderRadius: `${round.map((r) => `${r / sx}px`).join(' ')} / ${round.map((r) => `${r / sy}px`).join(' ')}`,
          }}
        />
      ))}
    </div>
  );
}
