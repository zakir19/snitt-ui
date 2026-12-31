import { clamp } from './kit.ts';

/**
 * Thick, printed-looking blocks, drawn on a flat canvas. A block is a rounded shape with a
 * depth, seen without perspective. What is seen of its side is the outline of its front and its
 * back together, so it is one clean shape however it turns.
 */
export type Point = [number, number];
export type Point3 = [number, number, number];
export type Matrix = [Point3, Point3, Point3];
export type Corners = [topLeft: number, topRight: number, bottomRight: number, bottomLeft: number];

const rad = Math.PI / 180;

/** Turns about x, then y, then z, in degrees. */
export function turn(x: number, y: number, z = 0): Matrix {
  const [cx, sx, cy, sy, cz, sz] = [Math.cos(x * rad), Math.sin(x * rad), Math.cos(y * rad), Math.sin(y * rad), Math.cos(z * rad), Math.sin(z * rad)];
  return [
    [cy * cz, sx * sy * cz - cx * sz, cx * sy * cz + sx * sz],
    [cy * sz, sx * sy * sz + cx * cz, cx * sy * sz - sx * cz],
    [-sy, sx * cy, cx * cy],
  ];
}
export const times = (a: Matrix, b: Matrix): Matrix =>
  a.map((row) => [0, 1, 2].map((column) => row[0] * b[0][column]! + row[1] * b[1][column]! + row[2] * b[2][column]!)) as Matrix;
export const place = (m: Matrix, [x, y, z]: Point3): Point3 => m.map((row) => row[0] * x + row[1] * y + row[2] * z) as Point3;

function outline(w: number, h: number, corners: Corners): Point[] {
  const [tl, tr, br, bl] = corners.map((corner) => clamp(corner, 0.01, Math.min(w, h) / 2)) as Corners;
  const points: Point[] = [];
  const bend = (cx: number, cy: number, r: number, from: number): void => {
    const steps = Math.max(3, Math.min(22, Math.ceil(r / 3)));
    for (let step = 0; step <= steps; step += 1) {
      const angle = (from + (90 * step) / steps) * rad;
      points.push([cx + Math.cos(angle) * r, cy + Math.sin(angle) * r]);
    }
  };
  const [x, y] = [w / 2, h / 2];
  bend(-x + tl, -y + tl, tl, 180);
  bend(x - tr, -y + tr, tr, 270);
  bend(x - br, y - br, br, 0);
  bend(-x + bl, y - bl, bl, 90);
  return points;
}

/** The smallest shape without dents around all points. */
function around(points: Point[]): Point[] {
  const sorted = [...points].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const half = (list: Point[]): Point[] => {
    const kept: Point[] = [];
    for (const point of list) {
      while (kept.length > 1) {
        const [a, b] = [kept.at(-2)!, kept.at(-1)!];
        if ((b[0] - a[0]) * (point[1] - a[1]) - (b[1] - a[1]) * (point[0] - a[0]) > 0) break;
        kept.pop();
      }
      kept.push(point);
    }
    kept.pop();
    return kept;
  };
  return [...half(sorted), ...half(sorted.reverse())];
}

const trace = (ctx: CanvasRenderingContext2D, points: Point[]): void => {
  ctx.beginPath();
  points.forEach(([x, y], index) => (index ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.closePath();
};

/** Dots of print: many in the light corner and in the dark one, few between. */
let grain: { light: HTMLCanvasElement; dark: HTMLCanvasElement } | undefined;
const GRAIN = 900;
function printGrain(): NonNullable<typeof grain> {
  if (grain) return grain;
  let seed = 7;
  const next = (): number => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
  const make = (tone: number, much: (u: number, v: number) => number): HTMLCanvasElement => {
    const canvas = Object.assign(document.createElement('canvas'), { width: GRAIN, height: GRAIN });
    const ctx = canvas.getContext('2d')!;
    const data = ctx.createImageData(GRAIN, GRAIN);
    for (let index = 0; index < GRAIN * GRAIN; index += 1) {
      const [u, v] = [(index % GRAIN) / GRAIN, Math.floor(index / GRAIN) / GRAIN];
      const chance = much(u, v);
      data.data.fill(tone, index * 4, index * 4 + 3);
      data.data[index * 4 + 3] = next() < chance ? 190 : 0;
    }
    ctx.putImageData(data, 0, 0);
    return canvas;
  };
  const smooth = (x: number): number => clamp(x) ** 2 * (3 - 2 * clamp(x));
  // Two soft bands of light run over the front, as over something lacquered.
  const band = (u: number, v: number, where: number, wide: number): number => Math.exp(-(((u * 0.52 + v * 0.86 - where) / wide) ** 2));
  grain = {
    light: make(255, (u, v) => 0.42 * smooth(1 - Math.hypot(u + 0.05, v + 0.08) / 0.8) + 0.13 * band(u, v, 0.42, 0.055) + 0.08 * band(u, v, 0.6, 0.03)),
    dark: make(8, (u, v) => 0.42 * smooth(1 - Math.hypot(1.06 - u, 1.06 - v) / 0.74)),
  };
  return grain;
}

export interface Face {
  color: string;
  /** Draws on the front, with the middle of the part at 0, 0. */
  art?: (ctx: CanvasRenderingContext2D) => void;
  /** 0 for a flat colour, 1 for all of the print. */
  print?: number;
  /** Paint that runs over the whole block from its corner. `far` goes from 0 to 1. */
  paint?: { color: string; far: number };
}

export interface Part {
  x: number;
  y: number;
  /** Towards the viewer. */
  z?: number;
  w: number;
  h: number;
  corners: Corners;
  deep: number;
  front: Face;
  back?: Face;
  side: string;
  /** Turned about its own middle. */
  own?: Matrix;
  scale?: number;
}

export interface Pose {
  x: number;
  y: number;
  turn: Matrix;
  scale: number;
  /** Size of the whole block, so that the print runs on from part to part. */
  whole: Point;
}

const flat = turn(0, 0);

export function drawParts(ctx: CanvasRenderingContext2D, parts: Part[], pose: Pose): void {
  const print = printGrain();
  const base = ctx.getTransform();
  const ready = parts
    .filter((part) => part.w > 0.5 && part.h > 0.5 && (part.scale ?? 1) > 0.002)
    .map((part) => {
      const m = times(pose.turn, part.own ?? flat);
      const middle = place(pose.turn, [part.x, part.y, part.z ?? 0]);
      return { part, m, middle };
    })
    .sort((a, b) => a.middle[2] - b.middle[2]);
  for (const { part, m, middle } of ready) {
    const s = pose.scale * (part.scale ?? 1);
    const [ox, oy] = [pose.x + middle[0] * pose.scale, pose.y + middle[1] * pose.scale];
    const depth: Point = [m[0][2] * part.deep * 0.5 * s, m[1][2] * part.deep * 0.5 * s];
    // A part that was turned over keeps its shape as you see it: the round corners stay outside.
    const [tl, tr, br, bl] = part.corners;
    const own = part.own ?? flat;
    const isOver = own[2][2] < 0;
    const shape = outline(part.w, part.h, isOver && own[0][0] < 0 ? [tr, tl, bl, br] : isOver ? [bl, br, tr, tl] : part.corners);
    const project = ([x, y]: Point, side: number): Point => [ox + (m[0][0] * x + m[0][1] * y) * s + depth[0] * side, oy + (m[1][0] * x + m[1][1] * y) * s + depth[1] * side];
    const isFront = m[2][2] >= 0;
    const near = isFront ? 1 : -1;
    ctx.setTransform(base);
    trace(ctx, around([...shape.map((point) => project(point, 1)), ...shape.map((point) => project(point, -1))]));
    ctx.fillStyle = part.side;
    ctx.fill();
    const face = isFront ? part.front : (part.back ?? part.front);
    ctx.save();
    trace(ctx, shape.map((point) => project(point, near)));
    ctx.fillStyle = face.color;
    ctx.fill();
    // A hair of the same colour, so no light comes through between the front and the side.
    ctx.strokeStyle = face.color;
    ctx.lineWidth = 0.6;
    ctx.stroke();
    ctx.clip();
    const strength = face.print ?? 1;
    // The back is written the right way round for whoever turns it over sideways or upside down.
    const mirrored = !isFront;
    const upsideDown = mirrored && m[1][1] < 0;
    const [a, b, c, d] = [m[0][0] * s, m[1][0] * s, m[0][1] * s, m[1][1] * s];
    const [fx, fy] = mirrored ? (upsideDown ? [1, -1] : [-1, 1]) : [1, 1];
    ctx.transform(a * fx, b * fx, c * fy, d * fy, ox + depth[0] * near, oy + depth[1] * near);
    if (face.paint && face.paint.far > 0) {
      const [w, h] = pose.whole;
      ctx.beginPath();
      ctx.arc(-part.x - w / 2, -part.y - h / 2, Math.hypot(w, h) * 1.02 * face.paint.far, 0, Math.PI * 2);
      ctx.fillStyle = face.paint.color;
      ctx.fill();
    }
    if (strength > 0) {
      ctx.globalAlpha = strength;
      const [w, h] = pose.whole;
      ctx.drawImage(print.light, -part.x - w / 2, -part.y - h / 2, w, h);
      ctx.drawImage(print.dark, -part.x - w / 2, -part.y - h / 2, w, h);
      ctx.globalAlpha = 1;
    }
    face.art?.(ctx);
    ctx.restore();
  }
  ctx.setTransform(base);
}

/** The same print over the whole picture, for when the block is so close that it is all there is. */
export function drawPrint(ctx: CanvasRenderingContext2D, strength: number, x = 0): void {
  if (strength <= 0) return;
  const print = printGrain();
  ctx.globalAlpha = Math.min(1, strength);
  ctx.drawImage(print.light, x, 0, 1920, 1080);
  ctx.drawImage(print.dark, x, 0, 1920, 1080);
  ctx.globalAlpha = 1;
}

/** The way of a knife through the block, a little further than the block on both sides. */
export function drawBlade(ctx: CanvasRenderingContext2D, pose: Pose, from: Point3, to: Point3, t: number, color = '#0b0d14'): void {
  if (t <= 0 || t >= 1) return;
  const [a, b] = [place(pose.turn, from), place(pose.turn, to)];
  const point = (share: number): Point => [pose.x + (a[0] + (b[0] - a[0]) * share) * pose.scale, pose.y + (a[1] + (b[1] - a[1]) * share) * pose.scale];
  const [head, tail] = [1 - (1 - clamp(t * 1.7)) ** 3, clamp(t * 1.7 - 0.7) ** 2];
  const [p, q] = [point(tail), point(head)];
  ctx.beginPath();
  ctx.moveTo(...p);
  ctx.lineTo(...q);
  ctx.strokeStyle = color;
  ctx.lineWidth = 5 * (1 - tail) + 1;
  ctx.lineCap = 'round';
  ctx.stroke();
}
