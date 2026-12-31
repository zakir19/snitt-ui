'use client';

import { useRef, type ComponentProps } from 'react';
import { Canvas, type Painting } from '../kit/canvas.tsx';
import { hash } from '../kit/random.ts';
import { Style, classes } from '../kit/style.tsx';

const css = `
.sp-pinwheel-stall{position:relative;isolation:isolate;width:100%;height:100%;overflow:clip;background:var(--sp-card);touch-action:pan-y}
.sp-pinwheel-stall canvas{position:absolute;inset:0;z-index:-1}
`;

interface Wheel {
  x: number;
  y: number;
  r: number;
  angle: number;
  /** Radians a second. */
  spin: number;
  /** How quickly this one runs down. */
  drag: number;
  paint: number;
}

interface Stall {
  wheels: Wheel[];
  rows: number[];
  last?: { x: number; y: number };
  greeted: boolean;
}

const FASTEST = 34;

function build({ width, height }: { width: number; height: number }): Stall {
  const rows = Math.max(2, Math.round(height / 120));
  const deep = height / rows;
  const r = Math.min(deep * 0.38, 46);
  const count = Math.max(3, Math.round(width / (r * 2.15)));
  const wheels: Wheel[] = [];
  const shelves: number[] = [];
  for (let row = 0; row < rows; row++) {
    shelves.push((row + 1) * deep - 9);
    const across = count - (row % 2);
    for (let column = 0; column < across; column++) {
      wheels.push({
        x: width / 2 + (column - (across - 1) / 2) * (width / count),
        y: row * deep + r + 8 + hash(column, row) * 6,
        r: r * (0.9 + hash(row, column + 7) * 0.14),
        angle: hash(column + 3, row) * Math.PI,
        spin: 0,
        drag: 0.35 + hash(column, row + 11) * 0.75,
        paint: (column + row * 3) % 4,
      });
    }
  }
  return { wheels, rows: shelves, greeted: false };
}

/** Four folded blades: a flat half, and a half of paper curled back to the pin that shows its other side. */
function blades(context: CanvasRenderingContext2D, r: number, front: string, back: string): void {
  for (let blade = 0; blade < 4; blade++) {
    context.save();
    context.rotate((blade * Math.PI) / 2);
    context.fillStyle = front;
    context.beginPath();
    context.moveTo(0, 0);
    context.lineTo(0, -r);
    context.lineTo(r * 0.72, -r * 0.72);
    context.closePath();
    context.fill();
    context.fillStyle = back;
    context.beginPath();
    context.moveTo(0, 0);
    context.quadraticCurveTo(r * 0.3, -r * 0.82, r * 0.72, -r * 0.72);
    context.quadraticCurveTo(r * 0.62, -r * 0.2, 0, 0);
    context.fill();
    context.strokeStyle = 'rgb(0 0 0 / .18)';
    context.lineWidth = 1;
    context.stroke();
    context.restore();
  }
}

export interface PinwheelStallProps extends ComponentProps<'div'> {
  /** How hard a pass of the pointer blows. */
  breath?: number;
}

/** Folded paper pinwheels wait on their shelves. Sweep past and each spins up by how close you came, then coasts down. */
export function PinwheelStall({ breath = 1, className, children, ...props }: PinwheelStallProps) {
  const box = useRef<HTMLDivElement>(null);

  const draw = ({ context, width, colors, pointer, state, delta, still }: Painting<Stall>): boolean => {
    // One gust on arrival, to say that they turn.
    if (!state.greeted && !still) {
      state.greeted = true;
      for (const wheel of state.wheels) wheel.spin = Math.max(0, 15 - Math.hypot(wheel.x, wheel.y) * 0.035);
    }
    if (pointer.inside && !still) {
      const from = state.last ?? pointer;
      const dx = pointer.x - from.x;
      const dy = pointer.y - from.y;
      const moved = Math.min(70, Math.hypot(dx, dy));
      if (moved > 0.5) {
        for (const wheel of state.wheels) {
          const long = dx * dx + dy * dy;
          const along = Math.max(0, Math.min(1, ((wheel.x - from.x) * dx + (wheel.y - from.y) * dy) / long));
          const ox = from.x + dx * along - wheel.x;
          const oy = from.y + dy * along - wheel.y;
          const near = Math.exp(-((Math.hypot(ox, oy) / (wheel.r * 1.7)) ** 2));
          // Air passing on one side pushes it one way, on the other side the other way.
          const side = ox * dy - oy * dx < 0 ? -1 : 1;
          wheel.spin = Math.max(-FASTEST, Math.min(FASTEST, wheel.spin + side * near * moved * 0.34 * breath));
        }
      }
      state.last = { x: pointer.x, y: pointer.y };
    } else state.last = undefined;

    for (const y of state.rows) {
      context.fillStyle = colors.soft;
      context.fillRect(0, y, width, 9);
      context.fillStyle = colors.edge;
      context.fillRect(0, y, width, 1.5);
    }
    let turning = false;
    for (const wheel of state.wheels) {
      // Air holds it back more the faster it goes, the bearing a little all the time.
      wheel.spin *= Math.exp(-wheel.drag * delta);
      wheel.spin -= Math.sign(wheel.spin) * Math.min(Math.abs(wheel.spin), 0.5 * delta);
      wheel.angle += wheel.spin * delta;
      const fast = Math.abs(wheel.spin);
      turning ||= fast > 0.01;
      const shelf = state.rows.find((y) => y > wheel.y)!;
      context.strokeStyle = colors.edge;
      context.lineWidth = 4;
      context.beginPath();
      context.moveTo(wheel.x, wheel.y);
      context.lineTo(wheel.x, shelf);
      context.stroke();

      const front = colors.series[[0, 7, 2, 3][wheel.paint]!]!;
      const back = `color-mix(in oklab, ${front} 45%, #fff)`;
      context.save();
      context.translate(wheel.x, wheel.y);
      // At speed the eye keeps what was there a moment ago.
      const smear = Math.min(1, fast / FASTEST);
      for (let ghost = fast > 6 ? 3 : 0; ghost >= 0; ghost--) {
        context.save();
        context.rotate(wheel.angle - Math.sign(wheel.spin) * ghost * (0.1 + smear * 0.22));
        context.globalAlpha = ghost ? 0.28 : 1 - smear * 0.3;
        blades(context, wheel.r, front, back);
        context.restore();
      }
      context.globalAlpha = smear * 0.5;
      context.strokeStyle = front;
      context.lineWidth = 2;
      for (const ring of [0.55, 0.85]) {
        context.beginPath();
        context.arc(0, 0, wheel.r * ring, wheel.angle * 0.3, wheel.angle * 0.3 + 4.2);
        context.stroke();
      }
      context.globalAlpha = 1;
      context.fillStyle = colors.card;
      context.beginPath();
      context.arc(0, 0, 5, 0, Math.PI * 2);
      context.fill();
      context.fillStyle = colors.ink;
      context.beginPath();
      context.arc(0, 0, 2.5, 0, Math.PI * 2);
      context.fill();
      context.restore();
    }
    return turning;
  };

  return (
    <>
      <Style name="pinwheel-stall">{css}</Style>
      <div {...props} ref={box} className={classes('sp sp-pinwheel-stall', className)}>
        <Canvas draw={draw} setup={build} pointerOver={box} still={0} />
        {children}
      </div>
    </>
  );
}
