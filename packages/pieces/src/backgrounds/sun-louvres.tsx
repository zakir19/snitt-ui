'use client';

import { useRef, type ComponentProps } from 'react';
import { Canvas, type Painting } from '../kit/canvas.tsx';
import { resolveColor } from '../kit/color.ts';
import { createSpring, type Spring } from '../kit/spring.ts';
import { Style, classes } from '../kit/style.tsx';

const css = `
.sp-sun-louvres{position:relative;isolation:isolate;width:100%;height:100%;overflow:clip;touch-action:pan-y}
.sp-sun-louvres canvas{position:absolute;inset:0;z-index:-1}
`;

// A building has its own materials; the mode only decides whether it is day or evening.
const PAINT = {
  sky: 'light-dark(#8fb3cc,#0c131d)',
  glass: 'light-dark(#3f627c,#16222f)',
  lamp: 'light-dark(#5b7f98,#c98f45)',
  slab: 'light-dark(#e9e5dc,#2a313c)',
  face: 'light-dark(#fbf9f4,#77818f)',
  turned: 'light-dark(#b9b4a8,#333b47)',
  edge: 'light-dark(#837d70,#a9b4c2)',
  sun: 'light-dark(#ffd25a,#ffc65c)',
};
type Paint = typeof PAINT;

const FLOORS = 3;
const SLAB = 12;
/** How fast the news of the sun travels along the facade, in pixels a second. */
const SPREAD = 300;

interface Fin {
  x: number;
  floor: number;
  turn: Spring;
}

interface Facade {
  pitch: number;
  fins: Fin[];
  /** Where the sun has been, newest last. Far fins look further back. */
  path: { time: number; x: number; y: number }[];
  from?: string;
  paint?: Paint;
}

const build = (slim: number) => ({ width }: { width: number; height: number }): Facade => {
  const count = Math.max(6, Math.round(width / slim));
  const pitch = width / count;
  const fins = Array.from({ length: count * FLOORS }, (_, index) => ({
    x: ((index % count) + 0.5) * pitch,
    floor: Math.floor(index / count),
    turn: createSpring(0, { bounce: 0.18, duration: 520 }),
  }));
  return { pitch, fins, path: [] };
};

export interface SunLouvresProps extends ComponentProps<'div'> {
  /** Distance from one fin to the next, in pixels. */
  slim?: number;
}

/** A front of upright fins that shade against the pointer as if it were the sun. The turn travels outward, fin by fin. */
export function SunLouvres({ slim = 22, className, children, ...props }: SunLouvresProps) {
  const box = useRef<HTMLDivElement>(null);

  const draw = ({ context, width, height, pointer, state, time, delta, still, colors }: Painting<Facade>): void => {
    if (state.from !== colors.paper && box.current) {
      state.from = colors.paper;
      state.paint = Object.fromEntries(Object.entries(PAINT).map(([name, value]) => [name, resolveColor(box.current!, value)])) as Paint;
    }
    const paint = state.paint ?? PAINT;
    // Left alone, the sun wanders slowly across the sky.
    const sun = pointer.inside
      ? { x: pointer.x, y: pointer.y }
      : { x: width * (0.5 + 0.42 * Math.cos(time * 0.42 + 2.4)), y: height * (0.24 + 0.12 * Math.sin(time * 0.84)) };
    state.path.push({ time, ...sun });
    while (state.path.length > 2 && state.path[1]!.time < time - 1.8) state.path.shift();

    const tall = (height - SLAB) / FLOORS;
    const blade = state.pitch * 0.96;
    context.fillStyle = paint.glass;
    context.fillRect(0, 0, width, height);
    for (let floor = 0; floor < FLOORS; floor++) {
      const top = SLAB + floor * tall;
      const room = tall - SLAB;
      // Rooms behind the glass, seen where the fins stand open.
      context.fillStyle = paint.lamp;
      for (let index = 0; index * 74 < width; index++) {
        if ((index * 7 + floor * 3) % 5 < 2) context.fillRect(index * 74 + 10, top + room * 0.2, 46, room * 0.8);
      }
      context.fillStyle = paint.slab;
      context.fillRect(0, top + room, width, SLAB);
    }
    context.fillRect(0, 0, width, SLAB);

    for (const fin of state.fins) {
      const top = SLAB + fin.floor * tall + 3;
      const long = tall - SLAB - 6;
      const late = Math.hypot(fin.x - sun.x, top + long / 2 - sun.y) / SPREAD;
      let seen = state.path[state.path.length - 1]!;
      for (let index = state.path.length - 1; index >= 0; index--) {
        seen = state.path[index]!;
        if (seen.time <= time - late) break;
      }
      const away = Math.max(-1, Math.min(1, (fin.x - seen.x) / (width * 0.4)));
      fin.turn.target = Math.sign(away) * Math.abs(away) ** 1.15 * 1.48;
      const angle = fin.turn.step({ delta, still });
      const side = Math.sin(angle);
      const wide = Math.max(2.5, blade * Math.cos(angle));

      context.globalAlpha = 0.28;
      context.fillStyle = '#000';
      context.fillRect(fin.x - wide / 2 + side * 11, top + 7, wide + Math.abs(side) * 3, long - 7);
      context.globalAlpha = 1;
      context.fillStyle = paint.turned;
      context.fillRect(fin.x - wide / 2, top, wide, long);
      // The face fades to its shaded colour as it turns from the viewer.
      context.globalAlpha = Math.cos(angle) ** 2;
      context.fillStyle = paint.face;
      context.fillRect(fin.x - wide / 2, top, wide, long);
      // Whatever still faces the sun close by is warmed by it.
      context.globalAlpha = 0.5 * Math.max(0, 1 - Math.hypot(fin.x - sun.x, top + long / 2 - sun.y) / 190);
      context.fillStyle = paint.sun;
      context.fillRect(fin.x - wide / 2, top, wide, long);
      context.globalAlpha = 1;
      // The thickness of the blade, on the side it swings towards.
      context.fillStyle = paint.edge;
      context.fillRect(fin.x + (side > 0 ? wide / 2 - 0.5 : -wide / 2 - 2.5), top, 3, long);
      context.fillRect(fin.x - 1, top - 3, 2, 3);
      context.fillRect(fin.x - 1, top + long, 2, 3);
    }

    const glow = context.createRadialGradient(sun.x, sun.y, 6, sun.x, sun.y, 54);
    glow.addColorStop(0, 'rgb(255 214 120 / .65)');
    glow.addColorStop(1, 'rgb(255 214 120 / 0)');
    context.fillStyle = glow;
    context.fillRect(sun.x - 54, sun.y - 54, 108, 108);
    context.fillStyle = paint.sun;
    context.beginPath();
    context.arc(sun.x, sun.y, 9, 0, Math.PI * 2);
    context.fill();
  };

  return (
    <>
      <Style name="sun-louvres">{css}</Style>
      <div {...props} ref={box} className={classes('sp sp-sun-louvres', className)}>
        <Canvas key={slim} draw={draw} setup={build(slim)} pointerOver={box} still={1} />
        {children}
      </div>
    </>
  );
}
