'use client';

import { useRef, type ComponentProps } from 'react';
import { Canvas, type Painting } from '../kit/canvas.tsx';
import { Style, classes } from '../kit/style.tsx';

const css = `
.sp-honey-coil{position:relative;isolation:isolate;width:100%;height:100%;overflow:clip;touch-action:pan-y;background:radial-gradient(120% 90% at 30% 20%,light-dark(#fbf5e9,#3a2c24),light-dark(#e9dcc3,#1f1713))}
.sp-honey-coil canvas{position:absolute;inset:0;z-index:-1}
`;

/** One place where honey landed. */
interface Drop {
  x: number;
  y: number;
  age: number;
  /** How high on the pile it came to rest. */
  high: number;
}

interface Pot {
  drops: Drop[];
  x: number;
  y: number;
  turn: number;
  pile: number;
  clock: number;
}

/** Seconds until a thread has melted into nothing. */
const LASTS = 7;

function pour(pot: Pot, aimX: number, aimY: number, delta: number, coil: number): void {
  pot.clock += delta;
  const dx = (aimX - pot.x) * Math.min(1, delta * 5);
  const dy = (aimY - pot.y) * Math.min(1, delta * 5);
  pot.x += dx;
  pot.y += dy;
  const pace = Math.hypot(dx, dy) / Math.max(delta, 0.001);
  // Held in one place the coils stack up. On the move they lie flat in loops.
  pot.pile += ((pace < 22 ? 24 : 0) - pot.pile) * Math.min(1, delta * (pace < 22 ? 0.8 : 6));
  for (let part = 1; part <= 4; part++) {
    pot.turn += (delta / 4) * Math.PI * 2 * 2.6;
    const reach = coil * (1 - pot.pile / 70) * (1 + 0.14 * Math.sin(pot.turn * 0.31));
    pot.drops.push({
      x: pot.x - dx * (1 - part / 4) + Math.cos(pot.turn) * reach,
      y: pot.y - dy * (1 - part / 4) + Math.sin(pot.turn) * reach * 0.56,
      age: delta * (1 - part / 4),
      high: pot.pile,
    });
  }
  for (const drop of pot.drops) drop.age += delta;
  while ((pot.drops[0]?.age ?? 0) > LASTS) pot.drops.shift();
}

/** Where a drop is drawn now: the pile sinks as it ages. */
const at = (drop: Drop): [number, number] => [drop.x, drop.y - drop.high * Math.exp(-drop.age * 0.55)];

export interface HoneyCoilProps extends ComponentProps<'div'> {
  /** Width of a coil, in pixels. */
  coil?: number;
  /** Thickness of the thread, in pixels. */
  thread?: number;
}

/** A thread of honey that pours where the pointer goes, coils as it lands and slowly melts flat. */
export function HoneyCoil({ coil = 30, thread = 10, className, children, ...props }: HoneyCoilProps) {
  const box = useRef<HTMLDivElement>(null);

  const setup = ({ width, height }: { width: number; height: number }): Pot => {
    const pot: Pot = { drops: [], x: width * 0.14, y: height * 0.74, turn: 0, pile: 0, clock: 0 };
    // It has been pouring for a few seconds: a trail of loops, then a stack.
    for (let step = 0; step < 300; step++) pour(pot, width * (step < 150 ? 0.14 + (step / 150) * 0.66 : 0.6), height * (step < 150 ? 0.74 - 0.2 * Math.sin(step / 48) : 0.62), 1 / 60, coil);
    return pot;
  };

  const draw = ({ context, width, height, pointer, state: pot, delta }: Painting<Pot>): void => {
    if (delta) {
      const t = pot.clock - 5;
      // Left alone, the pourer writes a slow figure and rests now and then.
      const idle = Math.floor(t / 6) * 3.8 + Math.max(0, (((t % 6) + 6) % 6) - 2.2);
      const aimX = pointer.inside ? pointer.x : width * (0.5 + 0.3 * Math.sin(idle * 0.7 + 0.35));
      const aimY = pointer.inside ? pointer.y : height * (0.62 + 0.14 * Math.sin(idle * 1.15));
      pour(pot, aimX, aimY, delta, coil);
    }
    const { drops } = pot;
    context.lineCap = 'round';
    context.lineJoin = 'round';
    const trace = (from: number, to: number, shift: number): void => {
      context.beginPath();
      for (let index = from; index <= to; index++) {
        const drop = drops[index];
        if (!drop) break;
        const [x, y] = at(drop);
        if (index === from) context.moveTo(x + shift, y + shift * 1.2);
        else context.lineTo(x + shift, y + shift * 1.2);
      }
    };
    // What is older than this has begun to melt. It is drawn in a few broad ages, each one
    // stroke, so that see-through honey does not darken where its pieces meet.
    const fresh = drops.findIndex((drop) => drop.age < LASTS * 0.34);
    const stroke = (from: number, to: number, colour: string, thick: number, shift: number): void => {
      context.strokeStyle = colour;
      context.lineWidth = Math.max(0.6, thick);
      trace(from, to, shift);
      context.stroke();
    };
    let from = 0;
    for (let band = 0; band < 6 && from < fresh; band++) {
      const age = LASTS * (1 - ((band + 1) / 6) * 0.66);
      let to = from;
      while (to < fresh && (drops[to]?.age ?? 0) > age) to++;
      const melt = Math.min(1, (age + LASTS * 0.055) / LASTS);
      const wide = thread * (0.9 + 2.3 * Math.sqrt(melt));
      // Flat ends, so that one age meets the next without a bead.
      context.lineCap = 'butt';
      context.globalAlpha = 1 - melt * melt;
      stroke(from, to, '#b96a08', wide, 0);
      stroke(from, to, '#e59a12', wide - 3, -0.7);
      // Still wet: a long glint lies along the pool.
      context.globalAlpha = (1 - melt) * 0.8;
      stroke(from, to, '#ffd66b', wide * 0.16, -wide * 0.22);
      context.lineCap = 'round';
      from = to;
    }
    // Fresh honey is solid and glossy, and each turn lies on the one before.
    context.globalAlpha = 0.18;
    stroke(Math.max(0, fresh), drops.length - 1, '#5a2c05', thread + 3, 3);
    context.globalAlpha = 1;
    for (let index = Math.max(0, fresh); index < drops.length - 1; index += 14) {
      const melt = (drops[index]?.age ?? 0) / LASTS;
      const wide = thread * (0.85 + 2.1 * Math.sqrt(melt));
      // The dark edge ends flat, or every piece would draw a ring around its end.
      context.lineCap = 'butt';
      stroke(index, index + 15, '#a75a07', wide + 1.6, 0);
      context.lineCap = 'round';
      stroke(index, index + 15, '#e59a12', wide - 0.8, -0.3);
      // The shine starts a little way back and mends the joint under it.
      stroke(Math.max(0, index - 5), index + 15, '#ffc43d', wide * 0.55 * (1 - melt), -1);
      stroke(Math.max(0, index - 5), index + 15, '#fff3c4', thread * 0.2 * (1 - melt * 2.6), -2);
    }
    // The falling thread: straight from the spoon, then leaning into the coil.
    const last = drops[drops.length - 1];
    if (!last) return;
    const [x, y] = at(last);
    context.globalAlpha = 1;
    const top = pot.x + Math.sin(pot.clock * 1.3) * 2;
    for (const [colour, thick, shift] of [
      ['#a75a07', thread * 0.72, 0],
      ['#f0a818', thread * 0.46, -0.3],
      ['#fff0b8', thread * 0.14, -1.2],
    ] as const) {
      context.strokeStyle = colour;
      context.lineWidth = thick;
      context.beginPath();
      context.moveTo(top + shift, -10);
      context.bezierCurveTo(top + shift, y * 0.55, pot.x + shift, y - 56, x + shift, y);
      context.stroke();
    }
    context.fillStyle = '#e9a015';
    context.beginPath();
    context.ellipse(x, y, thread * 0.75, thread * 0.5, 0, 0, Math.PI * 2);
    context.fill();
  };

  return (
    <>
      <Style name="honey-coil">{css}</Style>
      <div {...props} ref={box} className={classes('sp sp-honey-coil', className)}>
        <Canvas draw={draw} setup={setup} pointerOver={box} still={0} />
        {children}
      </div>
    </>
  );
}
