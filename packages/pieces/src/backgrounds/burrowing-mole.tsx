'use client';

import { useRef, type ComponentProps } from 'react';
import { Canvas, type Painting } from '../kit/canvas.tsx';
import { toRgb } from '../kit/color.ts';
import { createRandom, noise } from '../kit/random.ts';
import { Style, classes } from '../kit/style.tsx';

const css = `
.sp-burrowing-mole{position:relative;isolation:isolate;width:100%;height:100%;overflow:clip;background:light-dark(#6aa84f,#244a26);touch-action:pan-y}
.sp-burrowing-mole canvas{position:absolute;inset:0;z-index:-1}
`;

/** Side of a ground cell in pixels. */
const CELL = 3;

interface Crumb {
  x: number;
  y: number;
  up: number;
  vx: number;
  vy: number;
  rise: number;
  size: number;
}

interface Lawn {
  columns: number;
  rows: number;
  height: Float32Array;
  /** Bare earth, apart from height, so a trail stays brown while it sinks. */
  earth: Float32Array;
  grass: Float32Array;
  /** The grain of the soil, worked out once. */
  clods: Float32Array;
  sheet: HTMLCanvasElement;
  image: ImageData;
  crumbs: Crumb[];
  chance: () => number;
  mole?: { x: number; y: number };
  /** Seconds the mole has stayed in one place, and whether it has thrown up its hill there. */
  waited: number;
  nose: { x: number; y: number; out: number } | null;
  greeting: number;
}

/** A heap of earth: a little height and bare soil round a point. */
function heap(lawn: Lawn, px: number, py: number, radius: number, up: number): void {
  const { columns, rows, height, earth } = lawn;
  const cx = px / CELL;
  const cy = py / CELL;
  const reach = radius / CELL;
  for (let y = Math.max(1, Math.floor(cy - reach)); y < Math.min(rows - 1, cy + reach); y++) {
    for (let x = Math.max(1, Math.floor(cx - reach)); x < Math.min(columns - 1, cx + reach); x++) {
      const far = Math.hypot(x - cx, y - cy) / reach + (noise(x * 0.45, y * 0.45) - 0.5) * 0.7;
      if (far >= 1) continue;
      const at = y * columns + x;
      const dome = Math.sqrt(1 - Math.max(0, far) ** 2) * up * (0.75 + noise(x * 0.7, y * 0.7) * 0.5);
      height[at] = Math.max(height[at]!, dome);
      earth[at] = Math.max(earth[at]!, Math.min(1, (1 - far) * 2.2));
    }
  }
}

function crumbs(lawn: Lawn, x: number, y: number, count: number, force: number): void {
  for (let index = 0; index < count; index++) {
    const way = lawn.chance() * Math.PI * 2;
    const speed = (0.3 + lawn.chance()) * force;
    lawn.crumbs.push({ x, y, up: 2, vx: Math.cos(way) * speed, vy: Math.sin(way) * speed, rise: 50 + lawn.chance() * force * 1.6, size: 1.5 + lawn.chance() * 3 });
  }
  lawn.crumbs.splice(0, Math.max(0, lawn.crumbs.length - 140));
}

/** Digs from where it was to where it is, so a fast pointer leaves no gaps. */
function dig(lawn: Lawn, x: number, y: number): void {
  const from = lawn.mole ?? { x, y };
  const far = Math.hypot(x - from.x, y - from.y);
  for (let step = 4; step <= far; step += 4) {
    const t = step / far;
    const px = from.x + (x - from.x) * t + (lawn.chance() - 0.5) * 4;
    const py = from.y + (y - from.y) * t + (lawn.chance() - 0.5) * 4;
    heap(lawn, px, py, 11, 6);
    if (lawn.chance() < 0.16) crumbs(lawn, px, py, 1, 24);
  }
  lawn.mole = { x, y };
}

function build({ width, height }: { width: number; height: number }): Lawn {
  const columns = Math.ceil(width / CELL);
  const rows = Math.ceil(height / CELL);
  const sheet = document.createElement('canvas');
  sheet.width = columns;
  sheet.height = rows;
  const chance = createRandom(29);
  // Mown in stripes, with tufts.
  const grass = Float32Array.from({ length: columns * rows }, (_, at) => {
    const x = at % columns;
    const y = Math.floor(at / columns);
    return (Math.floor((x * CELL + y * CELL * 0.4) / 52) % 2 ? 1.07 : 0.95) * (0.9 + chance() * 0.16 + noise(x * 0.12, y * 0.12) * 0.1);
  });
  const clods = Float32Array.from({ length: columns * rows }, (_, at) => 0.82 + noise((at % columns) * 0.55, Math.floor(at / columns) * 0.55) * 0.42);
  return { clods, columns, rows, height: new Float32Array(columns * rows), earth: new Float32Array(columns * rows), grass, sheet, image: new ImageData(columns, rows), crumbs: [], chance, waited: 0, nose: null, greeting: 0 };
}

export interface BurrowingMoleProps extends ComponentProps<'div'> {
  /** Seconds until a trail has sunk back into the lawn. */
  heal?: number;
}

/** The pointer is a mole under a mown lawn. A ridge of earth heaves up behind it, and where it pauses it throws up a hill. */
export function BurrowingMole({ heal = 9, className, children, ...props }: BurrowingMoleProps) {
  const box = useRef<HTMLDivElement>(null);

  const draw = ({ context, width, height, colors, pointer, state: lawn, delta, still }: Painting<Lawn>): void => {
    const { columns, rows } = lawn;
    // Before anyone points, a mole of its own crosses the lawn.
    if (lawn.greeting < 1 && !pointer.inside) {
      const to = still ? 1 : Math.min(1, lawn.greeting + delta / 1.4);
      for (let t = lawn.greeting; t <= to; t += 0.02) dig(lawn, width * (-0.05 + 0.72 * t), height * (0.82 - 0.34 * t + 0.11 * Math.sin(t * 9)));
      lawn.greeting = to;
      if (to === 1) {
        heap(lawn, lawn.mole!.x, lawn.mole!.y, 36, 17);
        crumbs(lawn, lawn.mole!.x, lawn.mole!.y, 30, 60);
        lawn.nose = { ...lawn.mole!, out: still ? 1 : 0 };
        lawn.mole = undefined;
      }
    } else if (pointer.inside) {
      lawn.greeting = 1;
      const moved = lawn.mole ? Math.hypot(pointer.x - lawn.mole.x, pointer.y - lawn.mole.y) : Infinity;
      if (moved > 5) {
        dig(lawn, pointer.x, pointer.y);
        lawn.waited = 0;
        lawn.nose = null;
      } else if (lawn.waited < 0.45 && (lawn.waited += delta) >= 0.45) {
        heap(lawn, pointer.x, pointer.y, 36, 17);
        crumbs(lawn, pointer.x, pointer.y, 34, 70);
        lawn.nose = { x: pointer.x, y: pointer.y, out: 0 };
      }
    } else lawn.mole = undefined;

    const { image, sheet, earth, grass, clods } = lawn;
    const ground = lawn.height;
    const sink = still ? 0 : delta / heal;
    for (let at = 0; at < ground.length; at++) {
      if (earth[at]! > 0) {
        earth[at] = Math.max(0, earth[at]! - sink * 0.8);
        ground[at] = Math.max(0, ground[at]! - sink * 9);
      }
      const x = at % columns;
      const y = (at / columns) | 0;
      const h = ground[at]!;
      // Light from the upper left: a slope facing it is bright, its far side dark.
      const slope = x && y && x < columns - 1 && y < rows - 1 ? ground[at + columns + 1]! - ground[at - columns - 1]! : 0;
      const shadow = y > 3 && x > 3 ? Math.max(0, ground[at - columns * 3 - 3]! - h - 1) : 0;
      const light = 1 + Math.max(-0.5, Math.min(0.55, slope * 0.085)) - Math.min(0.35, shadow * 0.055);
      const soil = Math.min(1, earth[at]! * 1.5);
      const clod = clods[at]!;
      const tint = grass[at]! * light;
      const pixel = at * 4;
      image.data[pixel] = 100 * tint * (1 - soil) + 139 * clod * light * soil;
      image.data[pixel + 1] = 158 * tint * (1 - soil) + 94 * clod * light * soil;
      image.data[pixel + 2] = 68 * tint * (1 - soil) + 58 * clod * light * soil;
      image.data[pixel + 3] = 255;
    }
    sheet.getContext('2d')?.putImageData(image, 0, 0);
    context.drawImage(sheet, 0, 0, columns * CELL, rows * CELL);

    const nose = lawn.nose;
    // After dark the same lawn lies under moonlight: multiplied, so the lit slopes stay lit.
    const moonlight = (): void => {
      if (toRgb(colors.paper)[0] > 0.5) return;
      context.globalCompositeOperation = 'multiply';
      context.fillStyle = '#7d98c4';
      context.fillRect(0, 0, width, height);
      context.globalCompositeOperation = 'source-over';
    };
    if (nose) {
      nose.out = still ? 1 : Math.min(1, nose.out + delta * 2.2);
      const up = Math.max(0, nose.out * 3 - 2);
      context.save();
      context.translate(nose.x, nose.y);
      context.fillStyle = '#2a1b12';
      context.beginPath();
      context.ellipse(0, 0, 13, 10, 0, 0, Math.PI * 2);
      context.fill();
      // The mole looks out: dark head, pink snout with whiskers.
      context.scale(up, up);
      context.fillStyle = '#343038';
      context.beginPath();
      context.arc(0, -4, 12, 0, Math.PI * 2);
      context.fill();
      context.fillStyle = '#ef9aa4';
      context.beginPath();
      context.ellipse(0, -1, 5.5, 4.5, 0, 0, Math.PI * 2);
      context.fill();
      context.fillStyle = '#7a3a44';
      context.fillRect(-2.8, -2, 1.6, 2);
      context.fillRect(1.2, -2, 1.6, 2);
      context.fillStyle = '#fff';
      context.fillRect(-7, -10, 2, 2);
      context.fillRect(5, -10, 2, 2);
      context.strokeStyle = 'rgb(255 255 255 / .7)';
      context.lineWidth = 0.8;
      context.beginPath();
      for (const side of [-1, 1]) {
        context.moveTo(side * 6, 0);
        context.lineTo(side * 19, -3);
        context.moveTo(side * 6, 2);
        context.lineTo(side * 18, 5);
      }
      context.stroke();
      context.restore();
    }

    for (const crumb of lawn.crumbs) {
      if (still) break;
      if (crumb.up > 0) {
        crumb.rise -= 420 * delta;
        crumb.up = Math.max(0, crumb.up + crumb.rise * delta);
        crumb.x += crumb.vx * delta;
        crumb.y += crumb.vy * delta;
      }
    }
    for (const crumb of lawn.crumbs) {
      context.fillStyle = 'rgb(20 30 8 / .35)';
      context.fillRect(crumb.x + crumb.up * 0.3, crumb.y + 2, crumb.size, crumb.size * 0.6);
      context.fillStyle = '#7a5032';
      context.fillRect(crumb.x, crumb.y - crumb.up, crumb.size, crumb.size);
    }
    moonlight();
  };

  return (
    <>
      <Style name="burrowing-mole">{css}</Style>
      <div {...props} ref={box} className={classes('sp sp-burrowing-mole', className)}>
        <Canvas draw={draw} setup={build} pointerOver={box} still={2} />
        {children}
      </div>
    </>
  );
}
