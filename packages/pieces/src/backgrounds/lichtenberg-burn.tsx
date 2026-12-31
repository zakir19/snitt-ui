'use client';

import { useRef, type ComponentProps, type MouseEvent } from 'react';
import { Canvas, type Painting } from '../kit/canvas.tsx';
import { toRgb } from '../kit/color.ts';
import { spotOn } from '../kit/pointer.ts';
import { createRandom } from '../kit/random.ts';
import { Style, classes } from '../kit/style.tsx';

const css = `
.sp-lichtenberg-burn{position:relative;isolation:isolate;width:100%;height:100%;overflow:clip;background:#d9ae74}
.sp-lichtenberg-burn canvas{position:absolute;inset:0;z-index:-1}
.sp-lichtenberg-burn button{position:absolute;inset:0;width:100%;cursor:crosshair}
.sp-lichtenberg-burn button:focus-visible{outline:3px solid #3a1d0a;outline-offset:-8px}
`;

interface Spot {
  x: number;
  y: number;
  side: number;
  from: Spot | null;
  /** How heavy the char is here. The path that carried the current grows wide. */
  wide: number;
}

interface Burn {
  nails: { x: number; y: number }[];
  spots: Spot[];
  tips: { spot: Spot; way: number; age: number }[];
  met: [Spot, Spot] | null;
  flash: number;
  age: number;
  /** Steps of creeping that are due. */
  due: number;
}

interface Board {
  wood: HTMLCanvasElement;
  burns: Burn[];
  chance: () => number;
  taken: number;
}

const STEP = 3.2;
/** Steps a second: slow enough to watch each branch make up its mind. */
const CREEP = 36;

/** Planed birch: long grain that wavers, and two knots. */
function plank(width: number, height: number): HTMLCanvasElement {
  const sheet = document.createElement('canvas');
  sheet.width = width * 2;
  sheet.height = height * 2;
  const pen = sheet.getContext('2d');
  if (!pen) return sheet;
  pen.scale(2, 2);
  const chance = createRandom(8);
  const tone = pen.createLinearGradient(0, 0, 0, height);
  tone.addColorStop(0, '#dfb67c');
  tone.addColorStop(0.55, '#d6a96c');
  tone.addColorStop(1, '#caa064');
  pen.fillStyle = tone;
  pen.fillRect(0, 0, width, height);
  const knots = [
    [width * 0.8, height * 0.18],
    [width * 0.17, height * 0.86],
  ] as const;
  for (let y = -10; y < height + 10; y += 3 + chance() * 7) {
    pen.strokeStyle = `rgb(120 70 28 / ${0.08 + chance() * 0.2})`;
    pen.lineWidth = 0.6 + chance() * 1.8;
    pen.beginPath();
    const phase = chance() * 2;
    for (let x = 0; x <= width + 6; x += 6) {
      let at = y + Math.sin(x / 70 + phase + y / 40) * 4;
      // The grain flows round a knot.
      for (const [kx, ky] of knots) at += Math.sign(at - ky || 1) * 13 * Math.exp(-(((x - kx) / 34) ** 2) - ((at - ky) / 26) ** 2);
      pen.lineTo(x, at);
    }
    pen.stroke();
  }
  for (const [x, y] of knots) {
    for (let ring = 5; ring > 0; ring--) {
      pen.fillStyle = `rgb(110 62 24 / ${0.18 + (5 - ring) * 0.06})`;
      pen.beginPath();
      pen.ellipse(x, y, ring * 3.6, ring * 2.1, 0.08, 0, Math.PI * 2);
      pen.fill();
    }
  }
  return sheet;
}

export interface LichtenbergBurnProps extends ComponentProps<'div'> {
  /** How often a branch forks, from 0 to 1. */
  forking?: number;
  /** Name of the board for the keyboard and screen readers. */
  label?: string;
}

/** Click two spots on a board. Charred branches creep out from both and feel about until two twigs meet, and the path flashes. */
export function LichtenbergBurn({ forking = 0.6, label = 'Set a nail on the board', className, children, ...props }: LichtenbergBurnProps) {
  const box = useRef<HTMLDivElement>(null);
  const wake = useRef<() => void>(null);
  const clicks = useRef<({ x: number; y: number } | null)[]>([]);

  const press = (event: MouseEvent<HTMLButtonElement>): void => {
    // A key press has no place of its own.
    clicks.current.push(event.detail ? spotOn(event.currentTarget, event) : null);
    wake.current?.();
  };

  const nail = (board: Board, at: { x: number; y: number } | null, width: number, height: number): void => {
    let burn = board.burns[board.burns.length - 1];
    if (!burn || burn.nails.length === 2) {
      burn = { nails: [], spots: [], tips: [], met: null, flash: 0, age: 0, due: 0 };
      board.burns.push(burn);
      if (board.burns.length > 3) board.burns.shift();
    }
    let spot = at ?? { x: width * (0.24 + board.chance() * 0.1), y: height * (0.6 + board.chance() * 0.2) };
    const other = burn.nails[0];
    // Two nails on top of each other make no burn: the second goes across the board.
    if (other && Math.hypot(spot.x - other.x, spot.y - other.y) < 70) {
      spot = { x: other.x > width / 2 ? width * 0.18 : width * 0.82, y: other.y > height / 2 ? height * 0.24 : height * 0.76 };
    }
    burn.nails.push(spot);
    if (burn.nails.length < 2) return;
    burn.nails.forEach((pin, side) => {
      const goal = burn.nails[1 - side]!;
      const root: Spot = { ...pin, side, from: null, wide: 1 };
      burn.spots.push(root);
      const toward = Math.atan2(goal.y - pin.y, goal.x - pin.x);
      for (const turn of [0, 1.9, -1.9]) burn.tips.push({ spot: root, way: toward + turn, age: turn ? 14 : 0 });
    });
  };

  const creep = (burn: Burn, board: Board, width: number, height: number): void => {
    const { chance } = board;
    burn.age += 1;
    for (const tip of [...burn.tips]) {
      if (burn.met) return;
      const { spot } = tip;
      const goal = burn.nails[1 - spot.side]!;
      const toward = Math.atan2(goal.y - spot.y, goal.x - spot.x);
      // The pull of the other nail grows the longer they search.
      const pull = 0.04 + Math.min(0.5, burn.age / 300);
      tip.way += Math.atan2(Math.sin(toward - tip.way), Math.cos(toward - tip.way)) * pull + (chance() - 0.5) * 1.35;
      const next: Spot = { x: spot.x + Math.cos(tip.way) * STEP, y: spot.y + Math.sin(tip.way) * STEP, side: spot.side, from: spot, wide: 1 };
      burn.spots.push(next);
      tip.spot = next;
      tip.age += 1;
      const found = burn.spots.find((one) => one.side !== next.side && Math.hypot(one.x - next.x, one.y - next.y) < 5);
      if (found) {
        burn.met = [next, found];
        burn.flash = 1;
        for (const end of burn.met) for (let one: Spot | null = end; one; one = one.from) one.wide = 3;
        return;
      }
      const outside = next.x < 4 || next.y < 4 || next.x > width - 4 || next.y > height - 4;
      // Side shoots die young, but each nail keeps a few alive.
      const alive = burn.tips.filter((other) => other.spot.side === spot.side).length;
      if ((outside || (tip.age > 26 && chance() < 0.09)) && alive > 2) burn.tips.splice(burn.tips.indexOf(tip), 1);
      else if (chance() < forking * 0.2 && alive < 9) burn.tips.push({ spot: next, way: tip.way + (chance() < 0.5 ? -1 : 1) * (0.7 + chance() * 0.6), age: 8 });
    }
    if (burn.age > 700) burn.tips = [];
  };

  const draw = ({ context, width, height, colors, state: board, delta, still }: Painting<Board>): boolean => {
    while (board.taken < clicks.current.length) nail(board, clicks.current[board.taken++]!, width, height);
    context.drawImage(board.wood, 0, 0, width, height);
    // In a dark page the board lies in a dim workshop, and the embers carry further.
    if (toRgb(colors.paper)[0] < 0.5) {
      context.fillStyle = 'rgb(28 12 8 / .42)';
      context.fillRect(0, 0, width, height);
    }
    context.lineCap = 'round';
    let busy = false;
    for (const burn of board.burns) {
      if (burn.nails.length === 2 && !burn.met) {
        burn.due += still ? 800 : delta * CREEP;
        for (; burn.due >= 1 && burn.tips.length && !burn.met; burn.due--) creep(burn, board, width, height);
        busy = !burn.met && burn.tips.length > 0;
      }
      burn.flash = still ? 0 : Math.max(0, burn.flash - delta * 0.9);
      busy ||= burn.flash > 0;
      const line = (wide: number, thick: number, colour: string): void => {
        context.strokeStyle = colour;
        context.lineWidth = thick;
        context.beginPath();
        for (const spot of burn.spots) {
          if (!spot.from || spot.wide !== wide) continue;
          context.moveTo(spot.from.x, spot.from.y);
          context.lineTo(spot.x, spot.y);
        }
        context.stroke();
      };
      // A brown scorch round every branch, then the black char in it.
      line(1, 5, 'rgb(122 62 18 / .28)');
      line(3, 11, 'rgb(122 62 18 / .42)');
      line(1, 1.5, '#3b1c0a');
      line(3, 4, '#1d0c04');
      if (burn.flash > 0) {
        context.save();
        context.globalAlpha = Math.min(1, burn.flash * 1.5);
        context.shadowColor = '#ff7a18';
        context.shadowBlur = 28;
        line(3, 6, '#ffb84a');
        context.shadowBlur = 8;
        line(3, 2.5, '#fffdf0');
        context.restore();
        const [a] = burn.met!;
        const glow = context.createRadialGradient(a.x, a.y, 0, a.x, a.y, 90);
        glow.addColorStop(0, `rgb(255 240 200 / ${burn.flash ** 3})`);
        glow.addColorStop(1, 'rgb(255 160 60 / 0)');
        context.fillStyle = glow;
        context.fillRect(a.x - 90, a.y - 90, 180, 180);
      }
      // Embers at the tips while they creep.
      if (busy && !burn.met) {
        for (const { spot } of burn.tips) {
          context.fillStyle = 'rgb(255 122 24 / .4)';
          context.beginPath();
          context.arc(spot.x, spot.y, 4, 0, Math.PI * 2);
          context.fill();
          context.fillStyle = '#ffd36b';
          context.fillRect(spot.x - 1.2, spot.y - 1.2, 2.4, 2.4);
        }
      }
      for (const pin of burn.nails) {
        context.fillStyle = 'rgb(50 24 8 / .35)';
        context.beginPath();
        context.arc(pin.x + 2, pin.y + 3, 7, 0, Math.PI * 2);
        context.fill();
        context.fillStyle = '#8d939c';
        context.beginPath();
        context.arc(pin.x, pin.y, 6.5, 0, Math.PI * 2);
        context.fill();
        context.fillStyle = '#e6e9ee';
        context.beginPath();
        context.arc(pin.x - 2, pin.y - 2, 2.2, 0, Math.PI * 2);
        context.fill();
      }
    }
    return busy;
  };

  return (
    <>
      <Style name="lichtenberg-burn">{css}</Style>
      <div {...props} ref={box} className={classes('sp sp-lichtenberg-burn', className)}>
        <Canvas draw={draw} setup={({ width, height }) => ({ wood: plank(width, height), burns: [], chance: createRandom(5), taken: 0 })} wakeRef={wake} still={1} />
        <button type="button" aria-label={label} onClick={press} />
        {children}
      </div>
    </>
  );
}
