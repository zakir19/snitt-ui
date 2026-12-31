'use client';

import { useRef, type ComponentProps, type MouseEvent } from 'react';
import { Canvas, type Painting } from '../kit/canvas.tsx';
import { spotOn } from '../kit/pointer.ts';
import { createRandom, hash } from '../kit/random.ts';
import { Style, classes } from '../kit/style.tsx';

const css = `
.sp-orb-weaver{position:relative;isolation:isolate;width:100%;height:100%;overflow:clip;background:linear-gradient(light-dark(#dfe8ee,#0d141c),light-dark(#f3efe4,#1b2430))}
.sp-orb-weaver canvas{position:absolute;inset:0;z-index:-1}
.sp-orb-weaver button{position:absolute;inset:0;width:100%;cursor:pointer}
.sp-orb-weaver button:focus-visible{outline:2px solid var(--sp-ring);outline-offset:-6px}
`;

interface Knot {
  x: number;
  y: number;
  px: number;
  py: number;
  /** Where it belongs when the web is whole. */
  hx: number;
  hy: number;
  pinned: boolean;
}

interface Thread {
  a: Knot;
  b: Knot;
  /** 0 not there, 1 spun. In between, the spider is on it. */
  spun: number;
  torn: boolean;
}

interface Web {
  knots: Knot[];
  threads: Thread[];
  /** Threads still to spin, first first. */
  work: Thread[];
  spider: { x: number; y: number; heading: number; step: number; from: boolean };
  taken: number;
}

const SPOKES = 17;
const RINGS = 9;

function build({ width, height }: { width: number; height: number }): Web {
  const chance = createRandom(12);
  const cx = width * 0.6;
  const cy = height * 0.43;
  const knot = (x: number, y: number, pinned = false): Knot => ({ x, y, px: x, py: y, hx: x, hy: y, pinned });
  const hub = knot(cx, cy);
  const spokes = Array.from({ length: SPOKES }, (_, index) => {
    const angle = (index / SPOKES) * Math.PI * 2 + (chance() - 0.5) * 0.2;
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    // Each spoke runs until it finds the corner of wall it hangs from.
    const out = Math.min(cos > 0 ? (width - cx) / cos : cx / -cos, sin > 0 ? (height - cy) / sin : cy / -sin);
    const orb = Math.min(out, Math.min(width, height) * 0.5 * (0.85 + chance() * 0.2));
    const along = Array.from({ length: RINGS }, (_, ring) => {
      const far = orb * (0.14 + (ring / RINGS) * 0.86 + (index / SPOKES) * 0.075);
      return knot(cx + cos * far, cy + sin * far);
    });
    return [hub, ...along, knot(cx + cos * out, cy + sin * out, true)];
  });
  const thread = (a: Knot, b: Knot): Thread => ({ a, b, spun: 0, torn: false });
  const radial = spokes.flatMap((spoke) => spoke.slice(1).map((end, index) => thread(spoke[index]!, end)));
  const spiral: Thread[] = [];
  for (let ring = 1; ring <= RINGS; ring++) {
    for (let index = 0; index < SPOKES; index++) {
      const next = index + 1 === SPOKES ? (ring < RINGS ? spokes[0]![ring + 1]! : null) : spokes[index + 1]![ring]!;
      if (next) spiral.push(thread(spokes[index]![ring]!, next));
    }
  }
  const threads = [...radial, ...spiral];
  // She starts with most of the frame in place, and finishes the spiral in front of you.
  for (const one of radial) one.spun = 1;
  spiral.forEach((one, index) => (one.spun = index < spiral.length - SPOKES * 2 ? 1 : 0));
  const work = spiral.filter((one) => !one.spun);
  return { knots: [...new Set(spokes.flat())], threads, work, spider: { x: work[0]!.a.x, y: work[0]!.a.y, heading: 0, step: 0, from: true }, taken: 0 };
}

/** Lets the web give way and pull itself straight. */
function hang(web: Web, delta: number): number {
  const still = Math.min(delta * 60, 1.5);
  let motion = 0;
  const torn = web.threads.some((one) => one.torn);
  for (const knot of web.knots) {
    if (knot.pinned) continue;
    // A whole web finds its shape again, a torn one is left to gravity.
    const home = torn ? 0.012 : 0.06;
    const vx = (knot.x - knot.px) * 0.91 + (knot.hx - knot.x) * home * still;
    const vy = (knot.y - knot.py) * 0.91 + (knot.hy - knot.y) * home * still + (torn ? 0.07 * still : 0);
    knot.px = knot.x;
    knot.py = knot.y;
    knot.x += vx;
    knot.y += vy;
    motion += Math.abs(vx) + Math.abs(vy);
  }
  for (let round = 0; round < 3; round++) {
    for (const { a, b, spun } of web.threads) {
      if (spun < 1) continue;
      const rest = Math.hypot(a.hx - b.hx, a.hy - b.hy) * 0.96;
      const long = Math.hypot(b.x - a.x, b.y - a.y) || 1;
      if (long <= rest) continue;
      const pull = ((long - rest) / long) * 0.14;
      for (const [knot, sign] of [[a, 1], [b, -1]] as const) {
        if (knot.pinned) continue;
        knot.x += (b.x - a.x) * pull * sign;
        knot.y += (b.y - a.y) * pull * sign;
      }
    }
  }
  return motion;
}

export interface OrbWeaverProps extends ComponentProps<'div'> {
  /** How fast the spider walks, in pixels a second. */
  pace?: number;
  /** Name of the web for the keyboard and screen readers. */
  label?: string;
}

/** A spider finishes her web. Click and the threads snap and curl back, and she walks over to spin them again. */
export function OrbWeaver({ pace = 260, label = 'Tear the web', className, children, ...props }: OrbWeaverProps) {
  const box = useRef<HTMLDivElement>(null);
  const wake = useRef<() => void>(null);
  const clicks = useRef<({ x: number; y: number } | null)[]>([]);

  const press = (event: MouseEvent<HTMLButtonElement>): void => {
    clicks.current.push(event.detail ? spotOn(event.currentTarget, event) : null);
    wake.current?.();
  };

  const tear = (web: Web, x: number, y: number): void => {
    for (const one of web.threads) {
      const mx = (one.a.x + one.b.x) / 2;
      const my = (one.a.y + one.b.y) / 2;
      const far = Math.hypot(mx - x, my - y);
      if (!one.spun || far > 46) continue;
      one.spun = 0;
      one.torn = true;
      web.work.push(one);
    }
    // The hole springs open.
    for (const knot of web.knots) {
      const far = Math.hypot(knot.x - x, knot.y - y);
      if (knot.pinned || far > 90 || !far) continue;
      knot.px -= ((knot.x - x) / far) * (1 - far / 90) * 9;
      knot.py -= ((knot.y - y) / far) * (1 - far / 90) * 9;
    }
  };

  const draw = ({ context, width, height, colors, state: web, delta, still }: Painting<Web>): boolean => {
    while (web.taken < clicks.current.length) {
      const at = clicks.current[web.taken++];
      tear(web, at?.x ?? width * 0.42, at?.y ?? height * 0.5);
    }
    if (still) {
      for (const one of web.work) Object.assign(one, { spun: 1, torn: false });
      web.work = [];
    }
    const motion = still ? 0 : hang(web, delta);
    const { spider } = web;
    const job = web.work[0];
    let walking = false;
    if (job) {
      walking = true;
      // To one end first, then along the gap with silk coming out behind her.
      const goal = job.spun ? (spider.from ? job.b : job.a) : Math.hypot(job.a.x - spider.x, job.a.y - spider.y) < Math.hypot(job.b.x - spider.x, job.b.y - spider.y) ? job.a : job.b;
      const dx = goal.x - spider.x;
      const dy = goal.y - spider.y;
      const far = Math.hypot(dx, dy);
      const stride = Math.min(far, pace * delta);
      if (far > 1) {
        spider.x += (dx / far) * stride;
        spider.y += (dy / far) * stride;
        const turn = Math.atan2(dy, dx) - spider.heading;
        spider.heading += Math.atan2(Math.sin(turn), Math.cos(turn)) * Math.min(1, delta * 16);
        spider.step += stride;
      }
      if (job.spun) job.spun = Math.min(1, Math.max(0.01, 1 - (far - stride) / (Math.hypot(job.a.x - job.b.x, job.a.y - job.b.y) || 1)));
      if (far - stride < 1.5) {
        if (job.spun) {
          Object.assign(job, { spun: 1, torn: false });
          web.work.shift();
        } else {
          job.spun = 0.01;
          spider.from = goal === job.a;
        }
      }
    }

    context.lineCap = 'round';
    context.strokeStyle = colors.ink;
    context.globalAlpha = 0.55;
    context.lineWidth = 1;
    // Only a knot that still hangs on something can hold a loose end.
    const held = new Set(web.threads.filter((one) => one.spun >= 1).flatMap(({ a, b }) => [a, b]));
    context.beginPath();
    for (const { a, b, spun, torn } of web.threads) {
      if (spun >= 1) {
        context.moveTo(a.x, a.y);
        // Silk sags a little between its knots.
        context.quadraticCurveTo((a.x + b.x) / 2, (a.y + b.y) / 2 + Math.hypot(a.x - b.x, a.y - b.y) * 0.07, b.x, b.y);
      } else if (spun > 0) {
        const from = spider.from ? a : b;
        context.moveTo(from.x, from.y);
        context.lineTo(spider.x, spider.y);
      } else if (torn) {
        // The two loose ends curl up on themselves.
        for (const [end, other] of [[a, b], [b, a]] as const) {
          if (!held.has(end)) continue;
          let angle = Math.atan2(other.y - end.y, other.x - end.x);
          let x = end.x;
          let y = end.y;
          context.moveTo(x, y);
          const curl = (hash(end.hx, other.hy) - 0.5) * 1.6;
          for (let step = 0; step < 4; step++) {
            angle += curl * step * 0.22 + 0.1;
            x += Math.cos(angle) * 2.6;
            y += Math.sin(angle) * 2.6;
            context.lineTo(x, y);
          }
        }
      }
    }
    context.stroke();
    // Dew, caught at some of the knots.
    context.fillStyle = colors.ink;
    web.knots.forEach((knot, index) => {
      if (index % 7 === 3 && !knot.pinned) {
        context.beginPath();
        context.arc(knot.x, knot.y + 1, 1.8, 0, Math.PI * 2);
        context.fill();
      }
    });

    context.globalAlpha = 1;
    context.save();
    context.translate(spider.x, spider.y);
    context.rotate(spider.heading);
    // Dark legs by day, pale by night, so she is always seen.
    context.strokeStyle = colors.ink;
    context.fillStyle = '#8a4f2c';
    context.lineWidth = 1.8;
    for (let index = 0; index < 8; index++) {
      const side = index < 4 ? -1 : 1;
      const pair = index % 4;
      // Legs move in two alternating fours.
      const swing = walking ? Math.sin(spider.step * 0.42 + (index % 2) * Math.PI) * 3 : 0;
      const reach = [15, 7, -4, -13][pair]!;
      context.beginPath();
      context.moveTo(3 - pair * 2, side * 3);
      context.lineTo(reach * 0.55 + swing * 0.5, side * 13);
      context.lineTo(reach + swing, side * (18 - Math.abs(pair - 1.5) * 1.5));
      context.stroke();
    }
    context.beginPath();
    context.ellipse(-7, 0, 9, 7, 0, 0, Math.PI * 2);
    context.ellipse(5, 0, 5, 4.5, 0, 0, Math.PI * 2);
    context.fill();
    context.lineWidth = 1.4;
    context.stroke();
    // The cross on her back.
    context.strokeStyle = '#ffd98a';
    context.lineWidth = 1.6;
    context.beginPath();
    context.moveTo(-12, 0);
    context.lineTo(-3, 0);
    context.moveTo(-8, -4);
    context.lineTo(-8, 4);
    context.stroke();
    context.restore();
    return walking || motion > 0.6;
  };

  return (
    <>
      <Style name="orb-weaver">{css}</Style>
      <div {...props} ref={box} className={classes('sp sp-orb-weaver', className)}>
        <Canvas draw={draw} setup={build} wakeRef={wake} still={1} />
        <button type="button" aria-label={label} onClick={press} />
        {children}
      </div>
    </>
  );
}
