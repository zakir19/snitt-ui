'use client';

import { useMemo, useRef, type ComponentProps, type PointerEvent } from 'react';
import { Canvas, type Painting } from '../kit/canvas.tsx';
import { Style, classes } from '../kit/style.tsx';

const css = `
.sp-wave-tank{position:relative;isolation:isolate;width:100%;height:100%;overflow:clip;background:light-dark(#8cc3c9,#0e3a47)}
.sp-wave-tank canvas{position:absolute;inset:0;z-index:-1}
.sp-wave-tank-water{position:absolute;inset:0;cursor:crosshair;touch-action:none}
.sp-wave-tank-next{position:absolute;bottom:12px;inset-inline-end:12px;min-height:40px;padding:0 14px;border-radius:10px;background:var(--sp-card);color:var(--sp-ink);font-size:14px;font-weight:600;transition:scale var(--sp-press)}
.sp-wave-tank-next:active{scale:.96}
@media (prefers-reduced-motion:reduce){.sp-wave-tank-next{transition:none}}
`;

/** Pixels to a square of the sums. */
const CELL = 4;

/** A wall: from and to, as parts of the tank. */
type Wall = readonly [number, number, number, number];

const LAYOUTS: readonly (readonly Wall[])[] = [
  [[0.52, -0.1, 0.52, 0.41], [0.52, 0.59, 0.52, 1.1]],
  [[0.52, -0.1, 0.52, 0.3], [0.52, 0.42, 0.52, 0.58], [0.52, 0.7, 0.52, 1.1]],
  [[0.62, 0.22, 0.86, 0.72]],
];

interface Tank {
  columns: number;
  rows: number;
  now: Float32Array;
  before: Float32Array;
  wall: Uint8Array;
  picture: ImageData;
  sheet: HTMLCanvasElement;
  steps: number;
  /** How many walls were standing when the squares were last marked. */
  marked: string;
}

function mark(tank: Tank, walls: readonly Wall[], width: number, height: number): void {
  tank.wall.fill(0);
  for (const [x1, y1, x2, y2] of walls) {
    const length = Math.hypot((x2 - x1) * width, (y2 - y1) * height);
    for (let at = 0; at <= length; at += CELL / 2) {
      const t = length ? at / length : 0;
      const column = Math.floor(((x1 + (x2 - x1) * t) * width) / CELL);
      const row = Math.floor(((y1 + (y2 - y1) * t) * height) / CELL);
      for (let down = 0; down < 2; down++) {
        for (let across = 0; across < 2; across++) {
          const c = column + across;
          const r = row + down;
          if (c >= 0 && r >= 0 && c < tank.columns && r < tank.rows) tank.wall[r * tank.columns + c] = 1;
        }
      }
    }
  }
}

/** One step of the wave equation. Walls send back what reaches them, the rim swallows it. */
function step(tank: Tank, period: number): void {
  const { columns, rows, now, before, wall } = tank;
  for (let row = 1; row < rows - 1; row++) {
    for (let column = 1; column < columns - 1; column++) {
      const at = row * columns + column;
      if (wall[at]) continue;
      const here = now[at] ?? 0;
      const near =
        (wall[at - 1] ? here : (now[at - 1] ?? 0)) +
        (wall[at + 1] ? here : (now[at + 1] ?? 0)) +
        (wall[at - columns] ? here : (now[at - columns] ?? 0)) +
        (wall[at + columns] ? here : (now[at + columns] ?? 0));
      const rim = Math.min(column, row, columns - 1 - column, rows - 1 - row);
      before[at] = (2 * here - (before[at] ?? 0) + 0.3 * (near - 4 * here)) * (rim < 10 ? 0.9 + rim * 0.0097 : 0.998);
    }
  }
  tank.before = now;
  tank.now = before;
  tank.steps += 1;
  // The dipper: a small ball going up and down.
  const height = Math.sin((tank.steps / period) * Math.PI * 2) * 1.6;
  const column = Math.round(columns * 0.17);
  const row = Math.round(rows * 0.5);
  for (let down = -1; down <= 1; down++) for (let across = -1; across <= 1; across++) tank.now[(row + down) * columns + column + across] = height;
}

export interface WaveTankProps extends ComponentProps<'div'> {
  /** Distance from one ring to the next, in pixels. */
  wavelength?: number;
  /** Text of the button that sets up another wall. */
  action?: string;
}

/** A shallow tank with a dipper. Drag to lay a wall, and the rings bounce off it, bend round it and fan through gaps. */
export function WaveTank({ wavelength = 30, action = 'Change the wall', className, children, ...props }: WaveTankProps) {
  const box = useRef<HTMLDivElement>(null);
  const layout = useMemo(() => ({ index: 0, walls: [...(LAYOUTS[0] ?? [])] as Wall[], drawing: null as readonly [number, number] | null }), []);
  const wake = useRef<(() => void) | null>(null);
  const period = wavelength / CELL / Math.sqrt(0.3);

  const setup = ({ width, height }: { width: number; height: number }): Tank => {
    const columns = Math.ceil(width / CELL);
    const rows = Math.ceil(height / CELL);
    const sheet = Object.assign(document.createElement('canvas'), { width: columns, height: rows });
    const tank: Tank = { columns, rows, now: new Float32Array(columns * rows), before: new Float32Array(columns * rows), wall: new Uint8Array(columns * rows), picture: new ImageData(columns, rows), sheet, steps: 0, marked: '' };
    mark(tank, layout.walls, width, height);
    // Already running when you look in.
    for (let count = 0; count < 330; count++) step(tank, period);
    return tank;
  };

  const draw = ({ context, width, height, colors, state: tank, delta }: Painting<Tank>): void => {
    const key = JSON.stringify(layout.walls);
    if (key !== tank.marked) {
      mark(tank, layout.walls, width, height);
      tank.wall.forEach((solid, at) => {
        if (solid) tank.now[at] = tank.before[at] = 0;
      });
      tank.marked = key;
    }
    if (delta) for (let count = 0; count < 2; count++) step(tank, period);
    const { columns, rows, now, picture } = tank;
    // What a lamp throws through the water onto the floor: bright where the surface is curved like a lens.
    for (let row = 1; row < rows - 1; row++) {
      for (let column = 1; column < columns - 1; column++) {
        const at = row * columns + column;
        const bend = (4 * (now[at] ?? 0) - (now[at - 1] ?? 0) - (now[at + 1] ?? 0) - (now[at - columns] ?? 0) - (now[at + columns] ?? 0)) * 2.4;
        const light = bend > 0;
        const much = Math.min(1, Math.abs(bend));
        picture.data.set(light ? [242, 255, 250, much * 235] : [6, 44, 66, much * 170], at * 4);
      }
    }
    tank.sheet.getContext('2d')?.putImageData(picture, 0, 0);
    context.imageSmoothingQuality = 'high';
    context.drawImage(tank.sheet, 0, 0, columns * CELL, rows * CELL);
    context.lineCap = 'round';
    for (const [shift, colour, thick] of [
      [5, 'rgba(3,30,42,.28)', 9],
      [0, colors.ink, 9],
      [-1.5, 'rgba(128,128,128,.45)', 3],
    ] as const) {
      context.strokeStyle = colour;
      context.lineWidth = thick;
      context.beginPath();
      for (const [x1, y1, x2, y2] of layout.walls) {
        context.moveTo(x1 * width + shift, y1 * height + Math.abs(shift));
        context.lineTo(x2 * width + shift, y2 * height + Math.abs(shift));
      }
      context.stroke();
    }
    // The dipper on its arm.
    const x = Math.round(columns * 0.17) * CELL;
    const y = Math.round(rows * 0.5) * CELL;
    const up = Math.sin((tank.steps / period) * Math.PI * 2);
    context.strokeStyle = colors.ink;
    context.lineWidth = 3;
    context.beginPath();
    context.moveTo(-4, y - 26);
    context.lineTo(x, y - up * 2);
    context.stroke();
    context.fillStyle = 'rgba(3,30,42,.3)';
    context.beginPath();
    context.arc(x + 7 + up * 2, y + 8 + up * 2, 9, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = '#e2582f';
    context.beginPath();
    context.arc(x, y - up * 2, 9 + up, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = 'rgba(255,255,255,.7)';
    context.beginPath();
    context.arc(x - 3, y - up * 2 - 3, 2.5, 0, Math.PI * 2);
    context.fill();
  };

  const place = (event: PointerEvent): readonly [number, number] => {
    const frame = event.currentTarget.getBoundingClientRect();
    return [(event.clientX - frame.left) / frame.width, (event.clientY - frame.top) / frame.height];
  };

  return (
    <>
      <Style name="wave-tank">{css}</Style>
      <div {...props} ref={box} className={classes('sp sp-wave-tank', className)}>
        <Canvas draw={draw} setup={setup} wakeRef={wake} still={1} />
        <div
          className="sp-wave-tank-water"
          aria-hidden="true"
          onPointerDown={(event) => {
            event.currentTarget.setPointerCapture(event.pointerId);
            layout.drawing = place(event);
            layout.walls.push([...layout.drawing, ...layout.drawing]);
            if (layout.walls.length > 40) layout.walls.shift();
          }}
          onPointerMove={(event) => {
            const from = layout.drawing;
            if (!from) return;
            const to = place(event);
            layout.walls[layout.walls.length - 1] = [...from, ...to];
            const frame = event.currentTarget.getBoundingClientRect();
            // A long stroke is made of short straight pieces, so curves can be drawn.
            if (Math.hypot((to[0] - from[0]) * frame.width, (to[1] - from[1]) * frame.height) > 24) {
              layout.drawing = to;
              layout.walls.push([...to, ...to]);
              if (layout.walls.length > 40) layout.walls.shift();
            }
            wake.current?.();
          }}
          onPointerUp={() => (layout.drawing = null)}
          onPointerCancel={() => (layout.drawing = null)}
        />
        <span data-grab style={{ position: 'absolute', insetInlineStart: '30%', top: '14%', width: 1, height: 1, pointerEvents: 'none' }} />
        <button
          type="button"
          className="sp-wave-tank-next"
          onClick={() => {
            layout.index = (layout.index + 1) % LAYOUTS.length;
            layout.walls = [...(LAYOUTS[layout.index] ?? [])];
            wake.current?.();
          }}
        >
          {action}
        </button>
        {children}
      </div>
    </>
  );
}
