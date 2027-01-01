'use client';

import { useEffect, useRef, useState, type ComponentProps } from 'react';
import { useFrame } from '../kit/live.ts';
import { createRandom } from '../kit/random.ts';
import { createSpring } from '../kit/spring.ts';
import { Style, classes } from '../kit/style.tsx';

const css = `
.sp-clip-chain{display:grid;gap:10px;width:min(100%,280px)}
.sp-clip-chain-scene svg{width:100%;height:auto}
.sp-clip-chain :is(path,line){fill:none;stroke-linecap:round;stroke-linejoin:round}
.sp-clip-chain-steel{stroke:light-dark(#6a7280,#b3bac5)}
.sp-clip-chain-dipped{stroke:var(--sp-tone-ink)}
.sp-clip-chain-rail{stroke:var(--sp-edge);stroke-width:2}
.sp-clip-chain-cord{stroke:var(--sp-quiet);stroke-width:1.5}
.sp-clip-chain .sp-clip-chain-north{fill:light-dark(#cf3a2c,#dc5345)}
.sp-clip-chain .sp-clip-chain-south{fill:light-dark(#8b93a0,#a3abb7)}
.sp-clip-chain .sp-clip-chain-tray{fill:var(--sp-soft);stroke:var(--sp-edge);stroke-width:1.5}
.sp-clip-chain-words{display:flex;justify-content:space-between;gap:12px;font-weight:600}
.sp-clip-chain-words span:last-child{font-variant-numeric:tabular-nums}
.sp-clip-chain[data-failed] .sp-clip-chain-words{color:var(--sp-bad-ink)}
@media (forced-colors:active){.sp-clip-chain :is(path,line){stroke:CanvasText}.sp-clip-chain .sp-clip-chain-tray{fill:Canvas}}
`;

/** One paperclip, hanging down from 0,0. The next clip hooks in `HOOK` lower. */
const CLIP = 'M-2.6 7.700V21.700a2.600 2.600 0 0 0 5.200 0V3.900a3.900 3.900 0 0 0-7.800 0V24.700a5.200 5.200 0 0 0 10.400 0V7.700';
/** The right half of its lower bend, drawn again over the next clip, so the two really hold each other. */
const BEND = 'M0 29.900a5.200 5.200 0 0 0 5.200-5.200V21';
const HOOK = 27.6;

const MIDDLE = 140;
/** Where the lower end of the magnet is when the whole chain hangs free. */
const TOP = 66;
const MAGNET = 42;
const STEP = 1 / 120;

interface Pose {
  /** Where the lower end is, and how far it leans from hanging straight down, in degrees. */
  x: number;
  y: number;
  lean: number;
}

/** Where everything lies, the same on the server and in the browser. */
function layOut(count: number) {
  const link = Math.min(25, 176 / count);
  const floor = TOP + link * count + 14;
  const random = createRandom(count * 7 + 3);
  const places = Array.from({ length: count }, (_, index) => ({ index, rank: random() })).sort((a, b) => a.rank - b.rank);
  const homes: Pose[] = [];
  places.forEach(({ index }, place) => {
    const lean = (random() < 0.5 ? -1 : 1) * (80 + random() * 16);
    const middle = MIDDLE + ((place + 0.5) / count - 0.5) * 148;
    homes[index] = { x: middle - (Math.sin((lean * Math.PI) / 180) * link) / 2, y: floor - 6 - random() * 7, lean };
  });
  /** The height of the magnet with so many clips on it: the last one hangs just clear of the tray. */
  const magnetAt = (hung: number): number => floor - 14 - link * hung;
  const reach = (hung: number): number => (hung < count ? MIDDLE + (homes[hung]!.x - MIDDLE) * 0.6 : MIDDLE);
  return { count, link, floor, homes, magnetAt, reach, size: link / HOOK };
}

type Layout = ReturnType<typeof layOut>;

/** The picture when nothing moves any more. */
function atRest({ link, homes, magnetAt, reach }: Layout, held: number, height: number): { magnet: Pose; clips: Pose[] } {
  const magnet = { x: reach(height), y: magnetAt(height), lean: 0 };
  return { magnet, clips: homes.map((home, index) => (index < held ? { x: magnet.x, y: magnet.y + link * (index + 1), lean: 0 } : home)) };
}

const turn = (lean: number): [number, number] => [-Math.sin((lean * Math.PI) / 180), Math.cos((lean * Math.PI) / 180)];
const placeClip = ({ x, y, lean }: Pose, { link, size }: Layout): string => {
  const [across, down] = turn(lean);
  return `translate(${(x - across * link).toFixed(2)} ${(y - down * link).toFixed(2)}) rotate(${lean.toFixed(2)}) scale(${size.toFixed(3)})`;
};
/** The magnet swings from its upper end, where the cord is. */
const placeMagnet = ({ x, y, lean }: Pose): string => `translate(${x.toFixed(2)} ${(y - MAGNET).toFixed(2)}) rotate(${lean.toFixed(2)})`;
const placeCord = ({ x, y }: Pose): string => `M${x.toFixed(2)} 9V${(y - MAGNET - 4).toFixed(2)}`;

interface Body extends Pose {
  state: 'lying' | 'jumping' | 'hanging' | 'falling';
  /** Seconds since it jumped. */
  since: number;
  from: Pose;
  speedX: number;
  speedY: number;
}

interface Joint {
  x: number;
  y: number;
  oldX: number;
  oldY: number;
}

/** Everything that moves. The chain is a row of joints that keep their distance, so a tug at the top travels down. */
function createScene(layout: Layout, held: number, height: number) {
  const { link, floor, homes, magnetAt, reach } = layout;
  const start = atRest(layout, held, height);
  const x = createSpring(start.magnet.x, { bounce: 0, duration: 760 }, 0.02);
  const y = createSpring(start.magnet.y, { bounce: 0, duration: 520 }, 0.02);
  const lean = createSpring(0, { bounce: 0.35, duration: 460 }, 0.02);
  const body = (pose: Pose, index: number): Body => ({ ...pose, from: pose, since: 0, speedX: 0, speedY: 0, state: index < held ? 'hanging' : 'lying' });
  let bodies = start.clips.map(body);
  let joints: Joint[] = [start.magnet, ...start.clips.slice(0, held)].map((at) => ({ x: at.x, y: at.y, oldX: at.x, oldY: at.y }));
  let left = 0;

  const tip = (): Pose => {
    const [across, down] = turn(lean.value);
    return { x: x.value + across * MAGNET, y: y.value - MAGNET + down * MAGNET, lean: lean.value };
  };

  /** One small step of the chain. Returns how far its liveliest joint moved. */
  const swing = (): number => {
    let most = 0;
    for (const joint of joints.slice(1)) {
      const goX = (joint.x - joint.oldX) * 0.974;
      // Nothing is thrown up faster than it can hang.
      const goY = Math.max(-1.2, (joint.y - joint.oldY) * 0.974);
      most = Math.max(most, Math.abs(goX) + Math.abs(goY));
      joint.oldX = joint.x;
      joint.oldY = joint.y;
      joint.x += goX;
      joint.y = Math.min(floor - 6, joint.y + goY + 1500 * STEP * STEP);
    }
    const end = tip();
    Object.assign(joints[0]!, { x: end.x, y: end.y });
    for (let round = 0; round < 14; round += 1) {
      for (let index = 1; index < joints.length; index += 1) {
        const above = joints[index - 1]!;
        const below = joints[index]!;
        const wide = below.x - above.x;
        const high = below.y - above.y;
        const far = Math.hypot(wide, high) || 1;
        const pull = (far - link) / far;
        // The magnet does not give way.
        const share = index === 1 ? 1 : 0.5;
        below.x -= wide * pull * share;
        below.y -= high * pull * share;
        if (index > 1) {
          above.x += wide * pull * 0.5;
          above.y += high * pull * 0.5;
        }
      }
      // Two hooked clips bend, but never fold flat on each other.
      for (let index = 2; index < joints.length; index += 1) {
        const above = joints[index - 2]!;
        const below = joints[index]!;
        const wide = below.x - above.x;
        const high = below.y - above.y;
        const far = Math.hypot(wide, high) || 1;
        if (far >= link * 1.75) continue;
        const push = (link * 1.75 - far) / far;
        below.x += wide * push * 0.5;
        below.y += high * push * 0.5;
      }
    }
    return most;
  };

  /** Moves everything on. `near` says how close the next clip is to its turn, from 0 to 1. */
  const step = (want: number, level: number, near: number, delta: number): boolean => {
    let busy = false;
    let hung = joints.length - 1;
    // The chain breaks: everything below comes off at once and keeps the speed it had.
    if (hung > want) {
      for (let index = want; index < hung; index += 1) {
        const joint = joints[index + 1]!;
        Object.assign(bodies[index]!, { state: 'falling', speedX: (joint.x - joint.oldX) / STEP, speedY: (joint.y - joint.oldY) / STEP });
      }
      joints = joints.slice(0, want + 1);
      hung = want;
    }
    bodies.forEach((body, index) => {
      if (body.state === 'jumping' && index >= want) Object.assign(body, { state: 'falling', speedX: 0, speedY: 0 });
    });
    const next = bodies[hung];
    if (next && hung < want && next.state === 'lying') Object.assign(next, { state: 'jumping', since: 0, from: { x: next.x, y: next.y, lean: next.lean } });

    const height = Math.max(level > want ? level : 0, hung);
    x.target = reach(height);
    y.target = magnetAt(height);
    x.step({ delta, still: false });
    y.step({ delta, still: false });
    lean.target = Math.max(-16, Math.min(16, x.speed * 0.07));
    lean.step({ delta, still: false });
    busy ||= !x.resting || !y.resting || !lean.resting;

    left += delta;
    while (left >= STEP) {
      left -= STEP;
      if (swing() > 0.006) busy = true;
    }

    bodies.forEach((body, index) => {
      const home = homes[index]!;
      if (body.state === 'hanging') {
        const above = joints[index]!;
        const below = joints[index + 1]!;
        body.x = below.x;
        body.y = below.y;
        body.lean = (Math.atan2(above.x - below.x, below.y - above.y) * 180) / Math.PI;
        return;
      }
      if (body.state === 'jumping') {
        // Slow to let go of the tray, fast at the end, the way a magnet pulls.
        busy = true;
        body.since += delta;
        const gone = Math.min(1, body.since / 0.15) ** 2;
        const end = joints[index]!;
        // It hooks in at its full length. With too little room above the tray it still leans to where it lay.
        const room = Math.max(0, Math.min(link, floor - 6 - end.y));
        const aside = Math.sqrt(link * link - room * room) * (body.from.lean < 0 ? 1 : -1);
        body.x = body.from.x + (end.x + aside - body.from.x) * gone;
        body.y = body.from.y + (end.y + room - body.from.y) * gone;
        body.lean = body.from.lean + ((Math.atan2(-aside, room) * 180) / Math.PI - body.from.lean) * gone;
        if (gone < 1) return;
        body.state = 'hanging';
        // It arrives with the speed of the jump, and the chain feels it.
        const knock = Math.max(-0.7, Math.min(0.7, (end.x - body.from.x) * 0.025));
        end.oldX -= knock * 0.5;
        joints.push({ x: body.x, y: body.y, oldX: body.x - knock, oldY: body.y });
        return;
      }
      if (body.state === 'falling') {
        busy = true;
        body.speedY += 1500 * delta;
        body.y += body.speedY * delta;
        body.x += body.speedX * delta + (home.x - body.x) * Math.min(1, delta * 7);
        body.speedX *= 1 - Math.min(1, delta * 4);
        body.lean += (home.lean - body.lean) * Math.min(1, delta * 11);
        if (body.y < home.y) return;
        body.y = home.y;
        // One small hop on the tray.
        if (body.speedY > 120) body.speedY *= -0.28;
        else body.state = 'lying';
        return;
      }
      // The next clip already feels the magnet and lifts one end.
      const wanted = index === hung && want === level ? home.lean * (1 - 0.55 * near * near) : home.lean;
      const gap = wanted - body.lean;
      const drift = home.x - body.x;
      if (Math.abs(gap) + Math.abs(drift) > 0.05) busy = true;
      body.lean += gap * Math.min(1, delta * 12);
      body.x += drift * Math.min(1, delta * 12);
      body.y = home.y;
    });
    return busy;
  };

  return {
    step,
    /** Shows the end of every movement at once. */
    settle(want: number, level: number) {
      const rest = atRest(layout, want, level);
      bodies = rest.clips.map((pose, index) => ({ ...body(pose, index), state: index < want ? 'hanging' : 'lying' }));
      joints = [rest.magnet, ...rest.clips.slice(0, want)].map((at) => ({ x: at.x, y: at.y, oldX: at.x, oldY: at.y }));
      x.set(rest.magnet.x);
      y.set(rest.magnet.y);
      lean.set(0);
    },
    magnet: (): Pose => ({ x: x.value, y: y.value, lean: lean.value }),
    clip: (index: number): Pose => bodies[index]!,
  };
}

export interface ClipChainProps extends Omit<ComponentProps<'div'>, 'children'> {
  /** How far along the work is, from 0 to 100. */
  value: number;
  /** How many clips the whole chain has, from 3 to 12. */
  clips?: number;
  /** Turn it on when the work went wrong. The lower half of the chain drops. */
  failed?: boolean;
  /** What is being done. */
  label?: string;
  /** Said instead of the label when the chain is complete. */
  doneLabel?: string;
  /** Said instead of the label when it failed. */
  failedLabel?: string;
}

/**
 * Progress as a chain of paperclips. A magnet picks them off a tray one after
 * another, each hangs from the one before, and every tug swings down the chain.
 */
export function ClipChain({ value, clips = 8, failed = false, label = 'Uploading', doneLabel = 'Uploaded', failedLabel = 'Upload stopped', className, ...props }: ClipChainProps) {
  const at = Math.min(1, Math.max(0, value / 100));
  const done = at >= 1 && !failed;
  const count = Math.round(Math.min(12, Math.max(3, clips)));
  const percent = Math.round(at * 100);
  return (
    <>
      <Style name="clip-chain">{css}</Style>
      <div {...props} className={classes('sp sp-clip-chain', className)} data-failed={failed || undefined}>
        <div className="sp-clip-chain-scene" role="progressbar" aria-label={label} aria-valuenow={percent} aria-valuemin={0} aria-valuemax={100}>
          <Scene key={count} at={at} count={count} failed={failed} />
        </div>
        <span className="sp-clip-chain-words">
          <span role="status">{failed ? failedLabel : done ? doneLabel : label}</span>
          <span aria-hidden="true">{percent}%</span>
        </span>
      </div>
    </>
  );
}

function Scene({ at, count, failed }: { at: number; count: number; failed: boolean }) {
  const level = Math.floor(at * count + 1e-6);
  const want = failed ? Math.floor(level / 2) : level;
  const near = at * count - level;
  // What the server draws. From then on the frames move it, so this never changes.
  const [{ layout, rest }] = useState(() => {
    const made = layOut(count);
    return { layout: made, rest: atRest(made, want, level) };
  });
  const root = useRef<SVGSVGElement>(null);
  const scene = useRef<ReturnType<typeof createScene>>(undefined);

  const wake = useFrame(root, ({ delta, still }) => {
    const svg = root.current;
    if (!svg) return false;
    scene.current ??= createScene(layout, want, level);
    const now = scene.current;
    let busy = false;
    if (still) now.settle(want, level);
    else busy = now.step(want, level, near, delta);
    const magnet = now.magnet();
    svg.querySelector('[data-cord]')?.setAttribute('d', placeCord(magnet));
    svg.querySelector('[data-magnet]')?.setAttribute('transform', placeMagnet(magnet));
    for (const part of svg.querySelectorAll<SVGPathElement>('[data-clip]')) part.setAttribute('transform', placeClip(now.clip(Number(part.dataset.clip)), layout));
    return busy;
  });
  useEffect(() => wake(), [wake, want, level, near]);

  const draw = (d: string) =>
    rest.clips.map((pose, index) => <path key={index} data-clip={index} className={index % 3 === 1 ? 'sp-clip-chain-dipped' : 'sp-clip-chain-steel'} strokeWidth="2.3" d={d} transform={placeClip(pose, layout)} />);

  return (
    <svg ref={root} viewBox={`0 0 280 ${(layout.floor + 14).toFixed(0)}`} aria-hidden="true">
      <line className="sp-clip-chain-rail" x1="40" x2="240" y1="6" y2="6" />
      <path className="sp-clip-chain-cord" data-cord="" d={placeCord(rest.magnet)} />
      <g data-magnet="" transform={placeMagnet(rest.magnet)}>
        <path className="sp-clip-chain-cord" d="M0-4a3 3 0 0 1 0 6a3 3 0 0 1 0-6" />
        <path className="sp-clip-chain-north" d="M-8 21V4a3 3 0 0 1 3-3H5a3 3 0 0 1 3 3V21z" />
        <path className="sp-clip-chain-south" d="M-8 21H8V39a3 3 0 0 1-3 3H-5a3 3 0 0 1-3-3z" />
      </g>
      {draw(CLIP)}
      {draw(BEND)}
      <path className="sp-clip-chain-tray" d={`M36 ${(layout.floor - 4).toFixed(1)}H244L238 ${(layout.floor + 9).toFixed(1)}a4 4 0 0 1-4 3H46a4 4 0 0 1-4-3z`} />
    </svg>
  );
}
