'use client';

import { useRef, type ComponentProps } from 'react';
import { Canvas, type Painting } from '../kit/canvas.tsx';
import { createRandom } from '../kit/random.ts';
import { Style, classes } from '../kit/style.tsx';

const css = `
.sp-hawk-murmuration{position:relative;isolation:isolate;width:100%;height:100%;overflow:clip;touch-action:pan-y;background:linear-gradient(light-dark(#a9bde0,#2c3563),light-dark(#e3d3dc,#6d5276) 55%,light-dark(#f8cfa8,#c9776a))}
.sp-hawk-murmuration canvas{position:absolute;inset:0;z-index:-1}
`;

/** Side of the squares in which starlings see their neighbours. */
const CELL = 14;

interface Flock {
  count: number;
  /** x, y, speed across, speed down, for each bird. */
  birds: Float32Array;
  columns: number;
  rows: number;
  /** Birds, speed across and speed down summed in each square. */
  grid: Float32Array;
  hawk: { x: number; y: number; vx: number; vy: number; near: number };
  clock: number;
  land: Path2D;
}

/** Spruces along a ridge, in clumps and with gaps, as they stand when nobody planted them. */
function grow(width: number, height: number): Path2D {
  const random = createRandom(11);
  const land = new Path2D();
  const ridge = (x: number): number => height - 15 - 7 * Math.sin(x * 0.0057 + 1) - 4 * Math.sin(x * 0.0171);
  land.moveTo(-10, height + 2);
  for (let x = -10; x <= width + 20; x += 20) land.lineTo(x, ridge(x));
  land.lineTo(width + 20, height + 2);
  for (let x = -6; x < width + 12; ) {
    const clump = Math.max(0, Math.sin(x * 0.0113 + 2) * 0.6 + Math.sin(x * 0.0041) * 0.7);
    const tall = 9 + random() * 11 + clump * (22 + random() * 26);
    const tiers = Math.max(3, Math.round(tall / 8));
    const foot = ridge(x) + 5;
    const side = (way: 1 | -1): [number, number][] =>
      Array.from({ length: tiers }, (_, tier) => {
        const down = (tier + 1) / tiers;
        const reach = (1.5 + tall * 0.17 * down) * (0.75 + random() * 0.5);
        return [
          [x + way * reach, foot - tall * (1 - down)],
          [x + way * reach * 0.45, foot - tall * (1 - down) - 1.5],
        ] as [number, number][];
      }).flat();
    land.moveTo(x, foot - tall - 3);
    for (const [px, py] of side(1)) land.lineTo(px, py);
    for (const [px, py] of side(-1).toReversed()) land.lineTo(px, py);
    land.closePath();
    x += 3 + tall * 0.17 + random() * 7 + (random() < 0.08 ? 24 + random() * 30 : 0);
  }
  return land;
}

function fly(flock: Flock, width: number, height: number, delta: number): void {
  const { birds, grid, columns, rows, hawk, count } = flock;
  const t = (flock.clock += delta);
  grid.fill(0);
  const cellOf = (x: number, y: number): number => Math.min(rows - 1, Math.max(0, Math.floor(y / CELL))) * columns + Math.min(columns - 1, Math.max(0, Math.floor(x / CELL)));
  for (let at = 0; at < count * 4; at += 4) {
    const cell = cellOf(birds[at] ?? 0, birds[at + 1] ?? 0) * 3;
    grid[cell] = (grid[cell] ?? 0) + 1;
    grid[cell + 1] = (grid[cell + 1] ?? 0) + (birds[at + 2] ?? 0);
    grid[cell + 2] = (grid[cell + 2] ?? 0) + (birds[at + 3] ?? 0);
  }
  // Where the flock as a whole wants to be, and how it is stretched just now.
  const cx = width * (0.5 + 0.17 * Math.sin(t * 0.31) + 0.07 * Math.sin(t * 0.83));
  const cy = height * (0.43 + 0.12 * Math.sin(t * 0.47 + 1.3));
  const tilt = Math.sin(t * 0.23) * 1.1;
  const cos = Math.cos(tilt);
  const sin = Math.sin(tilt);
  const long = width * (0.3 + 0.07 * Math.sin(t * 0.61));
  const short = height * (0.13 + 0.05 * Math.sin(t * 0.77 + 2));
  const crowd = (column: number, row: number): number => grid[(Math.min(rows - 1, Math.max(0, row)) * columns + Math.min(columns - 1, Math.max(0, column))) * 3] ?? 0;
  for (let at = 0; at < count * 4; at += 4) {
    const x = birds[at] ?? 0;
    const y = birds[at + 1] ?? 0;
    let vx = birds[at + 2] ?? 0;
    let vy = birds[at + 3] ?? 0;
    const column = Math.floor(x / CELL);
    const row = Math.floor(y / CELL);
    const cell = cellOf(x, y) * 3;
    const near = Math.max(1, grid[cell] ?? 1);
    // Fly the way the neighbours fly.
    vx += ((grid[cell + 1] ?? 0) / near - vx) * delta * 3;
    vy += ((grid[cell + 2] ?? 0) / near - vy) * delta * 3;
    // Leave crowded air.
    vx -= (crowd(column + 1, row) - crowd(column - 1, row)) * delta * 9;
    vy -= (crowd(column, row + 1) - crowd(column, row - 1)) * delta * 9;
    const dx = x - cx;
    const dy = y - cy;
    const a = (dx * cos + dy * sin) / long;
    const b = (dy * cos - dx * sin) / short;
    const out = Math.max(0, Math.hypot(a, b) - 0.55);
    vx -= (dx / width) * out * delta * 420 + (dx / width) * delta * 45;
    vy -= (dy / height) * out * delta * 420 + (dy / height) * delta * 45;
    // They turn before they leave the sky they are seen in.
    vx += (Math.max(0, 30 - x) - Math.max(0, x - width + 30)) * delta * 9;
    vy += (Math.max(0, 40 - y) - Math.max(0, y - height + 70)) * delta * 9;
    // Folds in the air turn whole sheets of birds at once.
    vx += Math.sin(y * 0.031 + t * 1.7) * delta * 75 + Math.sin((x + y) * 0.017 - t) * delta * 45;
    vy += Math.sin(x * 0.027 - t * 1.3) * delta * 75;
    if (hawk.near > 0.01) {
      const hx = x - hawk.x - hawk.vx * 0.12;
      const hy = y - hawk.y - hawk.vy * 0.12;
      const far = Math.hypot(hx, hy) || 1;
      const fear = Math.max(0, 1 - far / 104) * hawk.near;
      vx += (hx / far) * fear * delta * 3000;
      vy += (hy / far) * fear * delta * 3000;
      // Nobody stays within reach of the talons, however the rest are flying.
      birds[at] = x + (hx / far) * fear * delta * 220;
      birds[at + 1] = y + (hy / far) * fear * delta * 220;
    }
    const pace = Math.hypot(vx, vy) || 1;
    const held = Math.min(hawk.near > 0.01 ? 250 : 105, Math.max(55, pace));
    vx *= held / pace;
    vy *= held / pace;
    birds[at] = (hawk.near > 0.01 ? (birds[at] ?? x) : x) + vx * delta;
    birds[at + 1] = (hawk.near > 0.01 ? (birds[at + 1] ?? y) : y) + vy * delta;
    birds[at + 2] = vx;
    birds[at + 3] = vy;
  }
}

function hatch({ width, height }: { width: number; height: number }): Flock {
  // A narrow sky is close to the eye, and flown on a phone: fewer birds fill it.
  const count = Math.min(width < 600 ? 1500 : 3200, Math.round((width * height) / 52));
  const birds = new Float32Array(count * 4);
  const random = createRandom(7);
  for (let at = 0; at < count * 4; at += 4) {
    const angle = random() * Math.PI * 2;
    const far = Math.sqrt(random());
    birds.set([width * (0.5 + 0.3 * far * Math.cos(angle)), height * (0.45 + 0.16 * far * Math.sin(angle)), 80, -20], at);
  }
  const columns = Math.ceil(width / CELL);
  const rows = Math.ceil(height / CELL);
  const flock: Flock = { count, birds, columns, rows, grid: new Float32Array(columns * rows * 3), hawk: { x: -200, y: -200, vx: 0, vy: 0, near: 0 }, clock: 0, land: grow(width, height) };
  // They have been at it for a while already. Long steps, so that nothing else has to wait for them.
  for (let step = 0; step < 56; step++) fly(flock, width, height, 1 / 9);
  return flock;
}

export interface HawkMurmurationProps extends ComponentProps<'div'> {
  /** Colour of the birds. Any CSS colour. */
  color?: string;
}

/** Thousands of starlings folding over an evening sky. The pointer is a hawk, and the flock tears open around it. */
export function HawkMurmuration({ color = '#171a2b', className, children, ...props }: HawkMurmurationProps) {
  const box = useRef<HTMLDivElement>(null);

  const draw = ({ context, width, height, pointer, state: flock, delta }: Painting<Flock>): void => {
    const { hawk, birds, count } = flock;
    if (pointer.inside) {
      if (hawk.near < 0.01) Object.assign(hawk, { x: pointer.x, y: pointer.y });
      hawk.vx = (pointer.x - hawk.x) * 12;
      hawk.vy = (pointer.y - hawk.y) * 12;
      hawk.x += hawk.vx * delta;
      hawk.y += hawk.vy * delta;
    }
    hawk.near += ((pointer.inside ? 1 : 0) - hawk.near) * Math.min(1, delta * 6);
    if (delta) fly(flock, width, height, delta);
    const t = flock.clock;
    context.strokeStyle = color;
    context.lineCap = 'round';
    // A wave of banking birds shows more wing, so a dark band runs through the flock.
    for (const banking of [false, true]) {
      context.lineWidth = banking ? 1.7 : 1.05;
      context.globalAlpha = banking ? 0.95 : 0.78;
      context.beginPath();
      for (let at = 0; at < count * 4; at += 4) {
        const x = birds[at] ?? 0;
        const y = birds[at + 1] ?? 0;
        const wave = Math.sin((x * 0.8 + y * 0.6) * 0.035 - t * 4.2 + Math.sin(y * 0.02 + t));
        if (wave > 0.62 !== banking) continue;
        const pace = Math.hypot(birds[at + 2] ?? 0, birds[at + 3] ?? 0) || 1;
        const ux = (birds[at + 2] ?? 0) / pace;
        const uy = (birds[at + 3] ?? 0) / pace;
        const beat = banking ? 2.7 : 1.3 + 0.9 * Math.abs(Math.sin(t * 9 + at));
        context.moveTo(x - ux * 1.8 - uy * beat, y - uy * 1.8 + ux * beat);
        context.lineTo(x, y);
        context.lineTo(x - ux * 1.8 + uy * beat, y - uy * 1.8 - ux * beat);
      }
      context.stroke();
    }
    context.globalAlpha = hawk.near;
    if (hawk.near > 0.01) {
      context.save();
      context.translate(hawk.x, hawk.y);
      context.rotate(Math.atan2(hawk.vy, hawk.vx || 1));
      context.fillStyle = color;
      context.beginPath();
      // Seen from below: hooked head, swept wings, a narrow tail.
      context.moveTo(17, 0);
      context.quadraticCurveTo(10, -4, 4, -4);
      context.quadraticCurveTo(0, -20, -17, -27);
      context.quadraticCurveTo(-6, -13, -7, -4);
      context.lineTo(-19, -6);
      context.lineTo(-16, 0);
      context.lineTo(-19, 6);
      context.lineTo(-7, 4);
      context.quadraticCurveTo(-6, 13, -17, 27);
      context.quadraticCurveTo(0, 20, 4, 4);
      context.quadraticCurveTo(10, 4, 17, 0);
      context.fill();
      context.restore();
    }
    // The land they will roost on.
    context.globalAlpha = 1;
    context.fillStyle = color;
    context.fill(flock.land);
  };

  return (
    <>
      <Style name="hawk-murmuration">{css}</Style>
      <div {...props} ref={box} className={classes('sp sp-hawk-murmuration', className)}>
        <Canvas draw={draw} setup={hatch} pointerOver={box} still={0} />
        {children}
      </div>
    </>
  );
}
