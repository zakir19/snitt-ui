'use client';

import { useRef, type ComponentProps } from 'react';
import { Canvas, type Painting } from '../kit/canvas.tsx';
import { resolveColor } from '../kit/color.ts';
import { Style, classes } from '../kit/style.tsx';

const css = `
.sp-slat-gallop{position:relative;isolation:isolate;width:100%;height:100%;overflow:clip}
.sp-slat-gallop canvas{position:absolute;inset:0;z-index:-1}
`;

const PAINT = {
  room: 'light-dark(#e9e2d3,#15120e)',
  strip: 'light-dark(#fffaf0,#e6dcc4)',
  horse: '#17130f',
  drum: 'light-dark(#14110f,#000)',
  rim: 'light-dark(#8a3b22,#a84c2c)',
  table: 'light-dark(#c9bfa9,#2b251d)',
};

/** Drawings in one stride. */
const STRIDE = 8;
/** Slits round the whole drum. */
const SLITS = 36;

/** A bone with flesh on it: thick where it starts, slim where it ends, round at both. */
function limb(pen: CanvasRenderingContext2D, x: number, y: number, toX: number, toY: number, thick: number, slim: number): void {
  const way = Math.atan2(toY - y, toX - x);
  pen.beginPath();
  pen.arc(x, y, thick, way + Math.PI / 2, way - Math.PI / 2);
  pen.arc(toX, toY, slim, way - Math.PI / 2, way + Math.PI / 2);
  pen.fill();
}

/** One leg in two bones, from hip or shoulder. It swings, and folds while it comes forward. */
function leg(pen: CanvasRenderingContext2D, x: number, y: number, u: number, front: boolean): void {
  const swing = Math.sin(u * Math.PI * 2);
  const fold = Math.max(0, Math.cos(u * Math.PI * 2));
  const upper = Math.PI / 2 - swing * (front ? 1.05 : 0.9) + (front ? -0.05 : 0.15);
  const lower = upper + (front ? fold * 2 : -fold * 1.7 + 0.25);
  const kx = x + Math.cos(upper) * 17;
  const ky = y + Math.sin(upper) * 17;
  const hx = kx + Math.cos(lower) * 18;
  const hy = ky + Math.sin(lower) * 18;
  limb(pen, x, y, kx, ky, front ? 5.5 : 7, 3);
  limb(pen, kx, ky, hx, hy, 2.8, 1.9);
  // The hoof, a wedge tipped forward of the leg.
  limb(pen, hx, hy, hx + Math.cos(lower - 0.6) * 3.5, hy + Math.sin(lower - 0.6) * 3.5, 2.2, 3);
}

/** A galloping horse in a box about 100 by 70, with its middle at 0 0. */
function horse(pen: CanvasRenderingContext2D, u: number): void {
  const bob = Math.sin(u * Math.PI * 2 + 0.6) * 3;
  const nod = Math.sin(u * Math.PI * 2 - 0.6) * 0.09;
  pen.save();
  pen.translate(0, bob);
  pen.rotate(nod);
  leg(pen, -18, 2, u + 0.12, false);
  leg(pen, 16, 3, u + 0.62, true);
  leg(pen, -20, 3, u, false);
  leg(pen, 18, 3, u + 0.5, true);
  // Tail, streaming.
  pen.beginPath();
  pen.moveTo(-26, -7);
  pen.bezierCurveTo(-38, -14 - bob, -44, -2 + bob, -55, -8 + bob * 2);
  pen.bezierCurveTo(-46, 6, -36, -4, -26, 3);
  pen.fill();
  // Rump, barrel, chest, neck and head as one outline.
  pen.beginPath();
  pen.moveTo(-28, -3);
  pen.bezierCurveTo(-28, -14, -14, -13, -4, -9);
  pen.bezierCurveTo(4, -7, 9, -10, 13, -13);
  pen.bezierCurveTo(19, -20, 24, -27, 31, -29);
  pen.lineTo(33, -35);
  pen.lineTo(36, -29);
  pen.bezierCurveTo(41, -26, 46, -20, 49, -15);
  pen.bezierCurveTo(48, -10, 44, -10, 41, -13);
  pen.lineTo(34, -18);
  pen.bezierCurveTo(29, -13, 29, -6, 26, 1);
  pen.bezierCurveTo(22, 11, 12, 10, 4, 9);
  pen.bezierCurveTo(-6, 8, -10, 9, -16, 10);
  pen.bezierCurveTo(-24, 12, -29, 5, -28, -3);
  pen.fill();
  // Mane.
  pen.lineWidth = 3;
  pen.beginPath();
  pen.moveTo(29, -28);
  pen.quadraticCurveTo(14, -24 - bob, 6, -13 + bob * 0.5);
  pen.stroke();
  pen.restore();
}

interface Drum {
  turned: number;
  from?: string;
  paint?: typeof PAINT;
}

export interface SlatGallopProps extends ComponentProps<'div'> {
  /** How fast the drum is spun, in turns a second. */
  spin?: number;
  /** Seconds it spins before it is left to run down and gets a new push. */
  run?: number;
}

/** A zoetrope. The horses on the strip are still until the slats of the drum sweep past them, and then they gallop. */
export function SlatGallop({ spin = 0.16, run = 9, className, children, ...props }: SlatGallopProps) {
  const box = useRef<HTMLDivElement>(null);

  const draw = ({ context, width, height, state, time, delta, still, colors }: Painting<Drum>): void => {
    if (state.from !== colors.paper && box.current) {
      state.from = colors.paper;
      state.paint = Object.fromEntries(Object.entries(PAINT).map(([name, value]) => [name, resolveColor(box.current!, value)])) as typeof PAINT;
    }
    const paint = state.paint ?? PAINT;
    // A push, a long spin, running down, a moment of rest.
    const at = time % (run + 1.6);
    const push = Math.min(1, Math.max(0, (at - 0.5) / 1.2));
    const tire = Math.min(1, Math.max(0, (run + 0.8 - at) / 2));
    const speed = still ? 0 : push * push * (3 - 2 * push) * tire;
    state.turned += delta * speed * spin;

    const radius = Math.min(width * 0.47, 340);
    const middle = width / 2;
    const tall = Math.min(height * 0.64, radius * 1.15);
    const top = (height - tall) / 2 - 6;
    const dip = radius * 0.11;
    /** A point on the drum: its angle from the front, and how far down the wall. */
    const point = (angle: number, down: number): [number, number] => [middle + radius * Math.sin(angle), top + down + dip * Math.cos(angle)];
    const band = (from: number, to: number, start: number, end: number, fill: string): void => {
      context.fillStyle = fill;
      context.beginPath();
      for (let step = 0; step <= 16; step++) context.lineTo(...point(start + ((end - start) * step) / 16, from));
      for (let step = 16; step >= 0; step--) context.lineTo(...point(start + ((end - start) * step) / 16, to));
      context.fill();
    };

    context.fillStyle = paint.room;
    context.fillRect(0, 0, width, height);
    context.fillStyle = paint.table;
    context.beginPath();
    context.ellipse(middle, top + tall + dip * 0.6, radius * 1.04, dip * 1.5, 0, 0, Math.PI * 2);
    context.fill();

    // The inside of the far wall, with the strip of drawings.
    band(0, tall, Math.PI / 2, Math.PI * 1.5, paint.strip);
    band(0, 7, Math.PI / 2, Math.PI * 1.5, paint.rim);
    // As many drawings as fit round the drum with air between them.
    const count = Math.max(10, Math.round((radius * Math.PI * 2) / (tall * 0.75)));
    const size = Math.min(tall / 160, (radius * Math.PI * 2) / count / 112);
    // One ground line runs the whole way round the strip, under the hooves.
    const ground = tall * 0.53 + 39 * size;
    band(ground, ground + 1.5, Math.PI / 2, Math.PI * 1.5, paint.horse);
    // The drawings change once for each slit that passes, which is what the eye sees.
    const frame = Math.floor(state.turned * SLITS);
    context.fillStyle = paint.horse;
    context.strokeStyle = paint.horse;
    context.lineCap = 'round';
    // Nothing on the strip reaches past the wall of the drum.
    context.save();
    context.beginPath();
    context.rect(middle - radius, 0, radius * 2, height);
    context.clip();
    for (let index = 0; index < count; index++) {
      const angle = Math.PI + ((index - count / 2 + 0.5) * Math.PI * 2) / count;
      const depth = -Math.cos(angle);
      if (depth < 0.15) continue;
      const [x, y] = point(angle, tall * 0.53);
      context.save();
      context.translate(x, y);
      context.scale(size * (0.35 + 0.65 * depth), size);
      horse(context, (((frame - index) % STRIDE) + STRIDE) / STRIDE);
      context.restore();
    }
    context.restore();

    // The near wall: thin slats with the slits between them, sweeping past.
    const step = (Math.PI * 2) / SLITS;
    const shift = (state.turned * Math.PI * 2) % step;
    for (let index = -SLITS / 4 - 1; index <= SLITS / 4; index++) {
      const start = Math.max(-Math.PI / 2, index * step + shift);
      const end = Math.min(Math.PI / 2, index * step + shift + step * 0.24);
      if (end > start) band(0, tall, start, end, paint.drum);
    }
    // The wall is solid under the slits, and has a rim above them.
    band(tall * 0.86, tall + 4, -Math.PI / 2, Math.PI / 2, paint.drum);
    band(0, tall * 0.08, -Math.PI / 2, Math.PI / 2, paint.drum);
    band(tall * 0.91, tall * 0.94, -Math.PI / 2, Math.PI / 2, paint.rim);
    context.fillStyle = paint.drum;
    context.fillRect(middle - radius - 3, top, 6, tall);
    context.fillRect(middle + radius - 3, top, 6, tall);
  };

  return (
    <>
      <Style name="slat-gallop">{css}</Style>
      <div {...props} ref={box} className={classes('sp sp-slat-gallop', className)}>
        <Canvas draw={draw} setup={() => ({ turned: 0 })} still={0} />
        {children}
      </div>
    </>
  );
}
