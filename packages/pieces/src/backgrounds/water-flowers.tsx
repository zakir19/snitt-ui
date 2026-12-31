'use client';

import { useRef, type ComponentProps, type MouseEvent } from 'react';
import { Canvas, type Painting } from '../kit/canvas.tsx';
import { spotOn } from '../kit/pointer.ts';
import { createRandom, hash } from '../kit/random.ts';
import { createSpring, type Spring } from '../kit/spring.ts';
import { Style, classes } from '../kit/style.tsx';

const css = `
.sp-water-flowers{position:relative;isolation:isolate;width:100%;height:100%;overflow:clip;background:radial-gradient(circle at 35% 25%,light-dark(#bfe0dc,#16404a),light-dark(#86bcc0,#0a232d))}
.sp-water-flowers canvas{position:absolute;inset:0;z-index:-1}
.sp-water-flowers button{position:absolute;inset:0;width:100%;cursor:pointer}
.sp-water-flowers button:focus-visible{outline:2px solid var(--sp-ring);outline-offset:-6px}
`;

/** Outer petal, inner petal, heart. */
const PAPERS = [
  ['#e8476a', '#ff8fa3', '#ffd23f'],
  ['#f4f1ea', '#fff', '#e9a21f'],
  ['#f08a24', '#ffbe55', '#8a2f16'],
  ['#7458c9', '#ab93ee', '#ffe06b'],
  ['#d63384', '#f283bb', '#fff1a8'],
] as const;

/** Seconds from the click until the paper has drunk enough to stir. */
const SOAK = 0.55;
const MOST = 9;

interface Petal {
  angle: number;
  /** 0 outer, 1 middle, 2 inner. */
  layer: number;
  /** When it stirs, after the pellet has landed. */
  late: number;
  open: Spring;
}

interface Flower {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  turn: number;
  paper: number;
  age: number;
  petals: Petal[];
}

interface Pond {
  flowers: Flower[];
  chance: () => number;
  taken: number;
}

function flower(pond: Pond, x: number, y: number, age: number): void {
  const { chance } = pond;
  const count = 6 + Math.floor(chance() * 3);
  const petals: Petal[] = [];
  for (let layer = 0; layer < 3; layer++) {
    const many = count - layer;
    for (let index = 0; index < many; index++) {
      petals.push({ angle: (index / many) * Math.PI * 2 + layer * 0.45, layer, late: layer * 0.42 + chance() * 0.55, open: createSpring(age > 9 ? 1 : 0, { bounce: 0.45, duration: 330 }) });
    }
  }
  pond.flowers.push({ x, y, vx: (chance() - 0.5) * 8, vy: (chance() - 0.5) * 8, r: 38 + chance() * 14, turn: chance() * 6, paper: (pond.flowers.length + pond.taken) % PAPERS.length, age, petals });
  if (pond.flowers.length > MOST) pond.flowers.shift();
}

export interface WaterFlowersProps extends ComponentProps<'div'> {
  /** Name of the water for the keyboard and screen readers. */
  label?: string;
}

/** Click still water and a paper pellet drops in. It soaks, unfolds in jerks into a flower, and nudges the others aside. */
export function WaterFlowers({ label = 'Drop a paper flower into the water', className, children, ...props }: WaterFlowersProps) {
  const box = useRef<HTMLDivElement>(null);
  const clicks = useRef<({ x: number; y: number } | null)[]>([]);
  const wake = useRef<() => void>(null);

  const press = (event: MouseEvent<HTMLButtonElement>): void => {
    clicks.current.push(event.detail ? spotOn(event.currentTarget, event) : null);
    wake.current?.();
  };

  const build = ({ width, height }: { width: number; height: number }): Pond => {
    const pond: Pond = { flowers: [], chance: createRandom(23), taken: 0 };
    flower(pond, width * 0.24, height * 0.26, 10);
    flower(pond, width * 0.76, height * 0.74, 10);
    // One has only just gone in.
    flower(pond, width * 0.68, height * 0.3, 0);
    return pond;
  };

  const draw = ({ context, width, height, state: pond, time, delta, still }: Painting<Pond>): void => {
    while (pond.taken < clicks.current.length) {
      const at = clicks.current[pond.taken++];
      flower(pond, at?.x ?? width * (0.2 + pond.chance() * 0.6), at?.y ?? height * (0.2 + pond.chance() * 0.6), 0);
    }
    const { flowers } = pond;
    // Glints on still water.
    context.strokeStyle = 'rgb(255 255 255 / .22)';
    context.lineWidth = 1.5;
    context.lineCap = 'round';
    for (let index = 0; index < 22; index++) {
      const x = hash(index, 1) * width + Math.sin(time * 0.5 + index) * 7;
      const y = hash(index, 2) * height;
      context.beginPath();
      context.moveTo(x, y);
      context.quadraticCurveTo(x + 9, y - 2, x + 18, y);
      context.stroke();
    }

    // How much room a flower takes follows how far it has opened.
    const size = (one: Flower): number => one.r * (0.2 + 0.8 * Math.min(1, Math.max(0, (one.age - SOAK) / 1.6)));
    flowers.forEach((one, index) => {
      one.age += delta;
      for (const other of flowers.slice(index + 1)) {
        const dx = other.x - one.x;
        const dy = other.y - one.y;
        const far = Math.hypot(dx, dy) || 1;
        const over = size(one) + size(other) - far;
        if (over <= 0) continue;
        const push = still ? over / 2 / far : (over * 5 * delta) / far;
        if (still) {
          one.x -= dx * push;
          one.y -= dy * push;
          other.x += dx * push;
          other.y += dy * push;
        } else {
          one.vx -= dx * push;
          one.vy -= dy * push;
          other.vx += dx * push;
          other.vy += dy * push;
        }
      }
      const edge = size(one) * 0.8;
      one.vx += (Math.max(0, edge - one.x) - Math.max(0, one.x - width + edge)) * delta * 6 + Math.sin(time * 0.4 + one.turn) * delta * 2;
      one.vy += (Math.max(0, edge - one.y) - Math.max(0, one.y - height + edge)) * delta * 6 + Math.cos(time * 0.3 + one.turn) * delta * 2;
      const drag = Math.exp(-1.2 * delta);
      one.vx *= drag;
      one.vy *= drag;
      one.x += one.vx * delta;
      one.y += one.vy * delta;
      one.turn += (one.vx - one.vy) * delta * 0.006;
    });

    for (const one of flowers) {
      const since = still ? 10 : one.age - SOAK;
      const [outer, inner, heart] = PAPERS[one.paper]!;
      context.save();
      context.translate(one.x, one.y);
      // Rings run out from where it went in.
      if (since > -0.2 && since < 1.6) {
        for (const wait of [0, 0.25, 0.5]) {
          const age = since + 0.2 - wait;
          if (age <= 0) continue;
          context.strokeStyle = `rgb(255 255 255 / ${Math.max(0, 0.7 - age * 0.55)})`;
          context.beginPath();
          context.arc(0, 0, 8 + age * 70, 0, Math.PI * 2);
          context.stroke();
        }
      }
      if (since < 0) {
        // Falling: large and high above its shadow, then small in the water.
        const high = Math.max(0, 1 - one.age / (SOAK * 0.55));
        context.fillStyle = 'rgb(0 30 40 / .22)';
        context.beginPath();
        context.arc(3, 5, 8, 0, Math.PI * 2);
        context.fill();
        // A wad of folded paper, tight as a pea, that swells as it drinks.
        const swell = (1 + high) * (1 + Math.max(0, one.age - SOAK * 0.55) * 0.9);
        context.translate(0, -high * high * 90);
        context.scale(swell, swell);
        context.rotate(one.turn);
        for (let fold = 0; fold < 6; fold++) {
          context.rotate(Math.PI / 3);
          context.fillStyle = fold % 2 ? outer : inner;
          context.beginPath();
          context.moveTo(0, 0);
          context.lineTo(9, -2);
          context.lineTo(6, 7);
          context.closePath();
          context.fill();
          context.strokeStyle = 'rgb(60 10 30 / .4)';
          context.lineWidth = 0.8;
          context.stroke();
        }
        context.restore();
        continue;
      }
      context.rotate(one.turn);
      context.fillStyle = 'rgb(0 30 40 / .18)';
      context.beginPath();
      context.arc(4, 6, size(one) * 0.78, 0, Math.PI * 2);
      context.fill();
      for (const petal of one.petals) {
        const own = since - petal.late;
        // Paper swells unevenly: it gives a little, sticks, gives more.
        petal.open.target = own < 0 ? 0 : own < 0.3 ? 0.3 : own < 0.75 ? 0.68 : 1;
        const open = petal.open.step({ delta, still });
        const long = one.r * (1 - petal.layer * 0.27) * (0.24 + 0.76 * open);
        const wide = long * (0.2 + 0.2 * open);
        context.save();
        context.rotate(petal.angle + (1 - open) * (1.1 - petal.layer * 0.3));
        context.beginPath();
        context.moveTo(0, 0);
        context.bezierCurveTo(long * 0.35, -wide * 1.5, long * 0.95, -wide, long, 0);
        context.bezierCurveTo(long * 0.95, wide, long * 0.35, wide * 1.5, 0, 0);
        context.fillStyle = petal.layer === 1 ? inner : outer;
        context.fill();
        context.strokeStyle = 'rgb(60 10 30 / .22)';
        context.lineWidth = 1;
        context.stroke();
        // The fold down the middle of the paper.
        context.beginPath();
        context.moveTo(3, 0);
        context.lineTo(long * 0.82, 0);
        context.stroke();
        context.restore();
      }
      const stirred = Math.min(1, Math.max(0, since - 1.1) * 2);
      context.fillStyle = heart;
      context.beginPath();
      context.arc(0, 0, 3 + stirred * one.r * 0.14, 0, Math.PI * 2);
      context.fill();
      context.fillStyle = 'rgb(60 20 0 / .45)';
      for (let dot = 0; dot < 7 && stirred; dot++) {
        context.beginPath();
        context.arc(Math.cos(dot * 2.4) * Math.sqrt(dot) * stirred * 2.4, Math.sin(dot * 2.4) * Math.sqrt(dot) * stirred * 2.4, 1.2, 0, Math.PI * 2);
        context.fill();
      }
      context.restore();
    }
  };

  return (
    <>
      <Style name="water-flowers">{css}</Style>
      <div {...props} ref={box} className={classes('sp sp-water-flowers', className)}>
        <Canvas draw={draw} setup={build} wakeRef={wake} still={1} />
        <button type="button" aria-label={label} onClick={press} />
        {children}
      </div>
    </>
  );
}
