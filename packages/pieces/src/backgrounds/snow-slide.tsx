'use client';

import { useRef, type ComponentProps } from 'react';
import { Canvas, type Painting } from '../kit/canvas.tsx';
import { createRandom, hash } from '../kit/random.ts';
import { Style, classes } from '../kit/style.tsx';

const css = `
.sp-snow-slide{position:relative;isolation:isolate;display:grid;width:100%;height:100%;overflow:clip;color:light-dark(#10202f,#eef4fb);background:linear-gradient(light-dark(#8ea9c4,#0c1522),light-dark(#c3d3e2,#22344a))}
.sp-snow-slide canvas{position:absolute;inset:0;z-index:-1}
`;

/** Width of one column of snow. */
const BIN = 3;
/** How far snow can hang past the end of a ledge, in columns. */
const HANG = 3;

interface Ledge {
  left: number;
  top: number;
  depth: Float32Array;
  /** The depth at which this one gives way. */
  holds: number;
}

/** A lump of the slab that let go. */
interface Chunk {
  x: number;
  wide: number;
  tall: number;
  /** How long it hangs on to the rest after the slab tips. */
  late: number;
  /** Its own speed outwards, and its own turn. */
  push: number;
  spin: number;
  gone: boolean;
}

interface Slab {
  y: number;
  way: 1 | -1;
  age: number;
  chunks: Chunk[];
}

interface Flake {
  x: number;
  y: number;
  size: number;
  speed: number;
  life: number;
  vx: number;
}

interface Winter {
  ledges: Ledge[];
  flakes: Flake[];
  puffs: Flake[];
  slabs: Slab[];
  chance: () => number;
  time: number;
}

export interface SnowSlideProps extends ComponentProps<'div'> {
  /** How hard it snows. */
  snowfall?: number;
  /** What the snow settles on: a CSS selector inside this element. */
  on?: string;
}

/** Snow gathers on every heading and box, grows an overhang, and then one slab lets go and slides off with a puff. */
export function SnowSlide({ snowfall = 1, on = '[data-snow]', className, children, ...props }: SnowSlideProps) {
  const box = useRef<HTMLDivElement>(null);

  const build = ({ width, height }: { width: number; height: number }): Winter => {
    const chance = createRandom(41);
    const root = box.current!.getBoundingClientRect();
    // Its size on screen may be scaled, the drawing is not.
    const scale = root.width / width || 1;
    const ledges = Array.from(box.current!.querySelectorAll(on), (element, index) => {
      const area = element.getBoundingClientRect();
      const columns = Math.ceil(area.width / scale / BIN) + HANG * 2;
      // It has been snowing for a while already.
      const depth = Float32Array.from({ length: columns }, (_, at) => Math.min(1, Math.min(at, columns - 1 - at) / 6) * (9 + index * 3 + chance() * 1.5));
      return { left: (area.left - root.left) / scale - HANG * BIN, top: (area.top - root.top) / scale, depth, holds: 15 + index * 2 };
    });
    const flakes = Array.from({ length: Math.round((width * height) / 2600) }, () => ({ x: chance() * width, y: chance() * height, size: 0.8 + chance() * 2, speed: 26 + chance() * 34, life: 1, vx: 0 }));
    return { ledges, flakes, puffs: [], slabs: [], chance, time: 0 };
  };

  const release = (winter: Winter, ledge: Ledge): void => {
    const { chance } = winter;
    const count = ledge.depth.length;
    const wide = Math.floor(count * (0.4 + chance() * 0.25));
    // The heavier end goes, so no drift is left to grow for ever.
    const weight = (some: Float32Array): number => some.reduce((sum, one) => sum + one, 0);
    const rightward = weight(ledge.depth.subarray(count >> 1)) > weight(ledge.depth.subarray(0, count >> 1));
    const from = rightward ? count - wide : 0;
    const way = rightward ? 1 : -1;
    // It breaks where it likes: a few lumps of different sizes, the outermost leading.
    const chunks: Chunk[] = [];
    for (let at = from; at < from + wide; ) {
      const bins = Math.min(from + wide - at, 11 + Math.floor(chance() * 9));
      const depth = ledge.depth.subarray(at, at + bins).reduce((sum, one) => sum + one, 0) / bins;
      chunks.push({ x: ledge.left + at * BIN, wide: bins * BIN, tall: depth * 1.25 + 3, late: 0, push: 30 + chance() * 40, spin: way * (0.3 + chance() * 1.5), gone: false });
      at += bins;
    }
    (rightward ? [...chunks].reverse() : chunks).forEach((chunk, order) => (chunk.late = order * 0.09));
    ledge.depth.fill(0.6, from, from + wide);
    ledge.holds = 13 + chance() * 9;
    winter.slabs.push({ y: ledge.top, way, age: 0, chunks });
  };

  const puff = (winter: Winter, x: number, y: number, count: number): void => {
    for (let index = 0; index < count; index++) {
      const { chance } = winter;
      winter.puffs.push({ x: x + (chance() - 0.5) * 30, y, size: 0.8 + chance() * 2.4, speed: -10 - chance() * 70, life: 0.5 + chance() * 0.6, vx: (chance() - 0.5) * 110 });
    }
  };

  const draw = ({ context, width, height, state: winter, delta, still }: Painting<Winter>): void => {
    const { chance, ledges, flakes } = winter;
    winter.time += delta;
    for (const flake of flakes) {
      flake.y += flake.speed * delta;
      flake.x += Math.sin(winter.time + flake.size * 5) * 8 * delta;
      if (flake.y > height) Object.assign(flake, { y: -4, x: chance() * width });
    }
    for (const ledge of ledges) {
      const { depth } = ledge;
      const columns = depth.length;
      // Far more snow lands than the flakes in sight could bring.
      for (let drops = Math.round(columns * delta * 4.5 * snowfall + chance()); drops > 0; drops--) {
        const at = Math.floor(chance() * columns);
        for (let near = Math.max(0, at - 3); near <= Math.min(columns - 1, at + 3); near++) depth[near]! += 0.34 * (1 - Math.abs(near - at) / 4);
      }
      for (let at = 0; at < columns; at++) {
        // Snow cannot stand steeper than this: the rest rolls to the side, and off the end.
        const most = Math.min(Math.min(at, columns - 1 - at) * 4.5 + 3, ledge.holds + 4);
        depth[at] = Math.min(depth[at]!, most);
        if (at) depth[at]! += (depth[at - 1]! - depth[at]!) * 0.04;
      }
      const deep = depth.reduce((sum, one) => sum + one, 0) / columns;
      if (!still && deep > ledge.holds * 0.82 && !winter.slabs.some((slab) => slab.age < 0.7)) release(winter, ledge);
    }

    context.fillStyle = '#fff';
    context.strokeStyle = 'rgb(70 106 148 / .55)';
    context.lineWidth = 1;
    for (const flake of flakes) {
      context.globalAlpha = 0.5 + flake.size * 0.18;
      context.beginPath();
      context.arc(flake.x, flake.y, flake.size, 0, Math.PI * 2);
      context.fill();
    }
    context.globalAlpha = 1;

    // Fresh snow is white on top and takes the blue of the sky underneath.
    const snow = (top: number): CanvasGradient => {
      const shade = context.createLinearGradient(0, top - 24, 0, top + 6);
      shade.addColorStop(0.35, '#fff');
      shade.addColorStop(1, '#cbddf2');
      return shade;
    };

    /** A bank of snow standing on a line, rounded, with a rim that droops past both ends. */
    const bank = (left: number, top: number, depth: Float32Array): void => {
      const count = depth.length;
      const right = left + count * BIN;
      const high = (at: number): number => top - depth[Math.min(count - 1, at)]! * 1.25;
      context.beginPath();
      context.moveTo(left + 4, top + 5);
      context.quadraticCurveTo(left - 3, high(2) + 2, left + 3 * BIN, high(3));
      for (let at = 3; at < count - 6; at += 3) context.quadraticCurveTo(left + at * BIN, high(at), left + (at + 1.5) * BIN, (high(at) + high(at + 3)) / 2);
      context.quadraticCurveTo(right + 3, high(count - 3) + 2, right - 4, top + 5);
      context.quadraticCurveTo(right - 2 * HANG * BIN, top - 1, right - 3 * HANG * BIN, top + 2);
      context.lineTo(left + 3 * HANG * BIN, top + 2);
      context.quadraticCurveTo(left + 2 * HANG * BIN, top - 1, left + 4, top + 5);
      context.fillStyle = snow(top);
      context.fill();
      context.stroke();
    };
    for (const ledge of ledges) bank(ledge.left, ledge.top, ledge.depth);

    for (const slab of winter.slabs) {
      slab.age += delta;
      // It creeps to the edge in one piece, then comes apart as it goes over.
      const slide = Math.min(1, slab.age / 0.55);
      const places = slab.chunks.map((chunk, index) => {
        const free = Math.max(0, slab.age - 0.45 - chunk.late);
        return {
          chunk,
          index,
          x: chunk.x + chunk.wide / 2 + slab.way * (slide ** 2 * 24 + chunk.push * free),
          y: slab.y - chunk.tall / 2 + slide ** 3 * 3 + 460 * free * free,
          turn: chunk.spin * free,
        };
      });
      const lump = ({ chunk, index, x, y, turn }: (typeof places)[number]): void => {
        context.save();
        context.translate(x, y);
        context.rotate(turn);
        // A broken block: seven corners, no two alike, only just rounded.
        const corners = [[-1, -0.7], [-0.35, -1], [0.55, -0.9], [1, -0.35], [0.85, 0.85], [-0.1, 1], [-0.95, 0.75]].map(([across, down], corner): [number, number] => {
          const jitter = 0.8 + hash(index, corner) * 0.35;
          return [across! * (chunk.wide / 2 + 3) * jitter, down! * (chunk.tall / 2) * jitter];
        });
        context.beginPath();
        corners.forEach(([x, y], corner) => {
          const [fromX, fromY] = corners[(corner + 6) % 7]!;
          const [toX, toY] = corners[(corner + 1) % 7]!;
          context.lineTo(x + (fromX - x) * 0.25, y + (fromY - y) * 0.25);
          context.quadraticCurveTo(x, y, x + (toX - x) * 0.25, y + (toY - y) * 0.25);
        });
        context.closePath();
        context.restore();
      };
      const falling = places.filter(({ chunk }) => !chunk.gone);
      // All outlines first and all bodies after: lumps that still touch read as one mass.
      context.lineWidth = 2;
      for (const place of falling) {
        lump(place);
        context.stroke();
      }
      context.lineWidth = 1;
      for (const place of falling) {
        lump(place);
        context.fillStyle = snow(place.y + place.chunk.tall / 2);
        context.fill();
        const free = slab.age - 0.45 - place.chunk.late;
        if (free > 0 && free < 0.25 && !still) puff(winter, place.x, place.y, 1);
        if (place.y > height - 6) {
          puff(winter, place.x, height - 3, 16);
          place.chunk.gone = true;
        }
      }
    }
    winter.slabs = winter.slabs.filter((slab) => slab.chunks.some((chunk) => !chunk.gone));

    context.fillStyle = '#fff';
    for (const bit of winter.puffs) {
      bit.life -= delta;
      bit.speed += 130 * delta;
      bit.x += bit.vx * delta;
      bit.y += bit.speed * delta;
      context.globalAlpha = Math.max(0, Math.min(1, bit.life * 1.6));
      context.beginPath();
      context.arc(bit.x, bit.y, bit.size, 0, Math.PI * 2);
      context.fill();
    }
    winter.puffs = winter.puffs.filter((bit) => bit.life > 0);
    context.globalAlpha = 1;
  };

  return (
    <>
      <Style name="snow-slide">{css}</Style>
      <div {...props} ref={box} className={classes('sp sp-snow-slide', className)}>
        {children}
        <Canvas draw={draw} setup={build} still={1} />
      </div>
    </>
  );
}
