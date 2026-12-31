/**
 * Snitt's motion kit: springs that run as CSS or Web Animations instead of
 * JavaScript frames, with nothing to install.
 *
 * Moves use `translate`, which browsers can run beside the main thread. Safari
 * up to 27.3 is the exception: it computes `linear()` curves on the main thread.
 */

export interface SpringSettings {
  /** How far it overshoots, from 0 (not at all) to about 0.5 (rubber). */
  bounce: number;
  /** How long the main part of the movement feels, in milliseconds. */
  duration: number;
}

/** The five springs everything uses. The stylesheet gets the same ones as `--spring-<name>`. */
export const SPRINGS = {
  /** A control answering a finger. */
  press: { bounce: 0, duration: 180 },
  /** Something sliding to a new place: a thumb, a pill, a reordered row. */
  move: { bounce: 0.15, duration: 340 },
  /** Something small arriving: a menu, a tooltip, a tick. */
  pop: { bounce: 0.25, duration: 300 },
  /** Something large arriving: a dialog, a drawer, a panel. */
  settle: { bounce: 0.08, duration: 420 },
  /** A part coming loose from its block, or a rare moment of success. */
  loose: { bounce: 0.3, duration: 360 },
} as const satisfies Record<string, SpringSettings>;

export type SpringName = keyof typeof SPRINGS;

/** Close enough to rest that nobody can see the difference. */
const REST = 0.002;

/**
 * Where a damped spring is after `t` seconds, and how fast it is going. It
 * travels from 0 to 1 and starts with `velocity`, in lengths per second.
 */
export function springAt(
  t: number,
  { bounce, duration }: SpringSettings,
  velocity = 0,
): { position: number; speed: number } {
  const omega = (2 * Math.PI) / (duration / 1000);
  const damping = 1 - bounce;
  if (damping >= 1) {
    const slope = omega - velocity;
    const decay = Math.exp(-omega * t);
    return { position: 1 - decay * (1 + slope * t), speed: decay * (omega * (1 + slope * t) - slope) };
  }
  const wave = omega * Math.sqrt(1 - damping ** 2);
  const pull = damping * omega;
  const side = (pull - velocity) / wave;
  const decay = Math.exp(-pull * t);
  const cos = Math.cos(wave * t);
  const sin = Math.sin(wave * t);
  return {
    position: 1 - decay * (cos + side * sin),
    speed: decay * (pull * (cos + side * sin) + wave * (sin - side * cos)),
  };
}

/** When the spring has settled for good, in seconds. */
export function restTime(settings: SpringSettings, velocity = 0): number {
  const step = 0.005;
  let last = 0;
  for (let t = 0; t < 3; t += step) {
    if (Math.abs(1 - springAt(t, settings, velocity).position) > REST) last = t;
  }
  return last + step;
}

/** Drops the points a straight line between their neighbours already covers. */
function simplify(points: [number, number][], tolerance: number): [number, number][] {
  const first = points[0];
  const last = points.at(-1);
  if (!first || !last || points.length < 3) return points;
  let worst = 0;
  let split = 0;
  points.forEach(([x, y], index) => {
    const expected = first[1] + ((last[1] - first[1]) * (x - first[0])) / (last[0] - first[0]);
    const error = Math.abs(y - expected);
    if (error > worst) {
      worst = error;
      split = index;
    }
  });
  if (worst <= tolerance) return [first, last];
  return [
    ...simplify(points.slice(0, split + 1), tolerance).slice(0, -1),
    ...simplify(points.slice(split), tolerance),
  ];
}

export interface Timing {
  duration: number;
  easing: string;
}

const known = new Map<string, Timing>();

/**
 * A spring as a duration and a CSS `linear()` easing, for `element.animate()`
 * or a `transition`. Pass a start velocity to carry on from a movement that was
 * already under way.
 */
export function spring(settings: SpringName | SpringSettings, velocity = 0): Timing {
  const values = typeof settings === 'string' ? SPRINGS[settings] : settings;
  // Half a length per second cannot be seen, and rounding keeps the cache small.
  const start = Math.round(Math.max(-30, Math.min(30, velocity)) * 2) / 2;
  const key = `${values.bounce} ${values.duration} ${start}`;
  const cached = known.get(key);
  if (cached) return cached;

  const end = restTime(values, start);
  const samples = Array.from({ length: 121 }, (_, index): [number, number] => {
    const x = index / 120;
    return [x, index === 120 ? 1 : springAt(x * end, values, start).position];
  });
  const stops = simplify(samples, 0.0025).map(([x, y], index, all) => {
    const value = Number(y.toFixed(3));
    return index === 0 || index === all.length - 1 ? `${value}` : `${value} ${Number((x * 100).toFixed(1))}%`;
  });
  const timing = { duration: Math.round(end * 1000), easing: `linear(${stops.join(', ')})` };
  known.set(key, timing);
  return timing;
}

/**
 * Whether the person asked for less motion, in their system or in your app: a
 * switch of your own can set `data-motion="paused"` on the `html` element.
 */
export function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined') return false;
  return document.documentElement.dataset.motion === 'paused' || window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export interface MotionOptions extends Omit<KeyframeAnimationOptions, 'easing' | 'duration'> {
  /** One of the shared springs, or your own. */
  spring?: SpringName | SpringSettings;
  /** A fixed time instead of a spring, for fades. */
  duration?: number;
}

/** Everything that changes place, size or shape. Fades and colours are not in here. */
const MOVING = /^(?:translate|scale|rotate|transform|offset|clipPath|filter|width|height|left|right|top|bottom|inset|margin|padding|blockSize|inlineSize|strokeDash)/;

/** Keeps what fades and drops what moves. */
function withoutMovement(keyframes: PropertyIndexedKeyframes): PropertyIndexedKeyframes | undefined {
  const still = Object.fromEntries(Object.entries(keyframes).filter(([name]) => !MOVING.test(name)));
  return Object.keys(still).length ? still : undefined;
}

/**
 * Animates an element with a spring. With reduced motion only fades are left,
 * and when nothing is left it does nothing at all.
 */
export function motion(
  element: Element,
  keyframes: PropertyIndexedKeyframes,
  { spring: settings = 'move', duration, ...options }: MotionOptions = {},
): Animation | undefined {
  if (typeof element.animate !== 'function') return undefined;
  const reduced = prefersReducedMotion();
  const frames = reduced ? withoutMovement(keyframes) : keyframes;
  if (!frames) return undefined;
  const timing =
    duration !== undefined || reduced
      ? { duration: Math.min(duration ?? 150, reduced ? 150 : Infinity), easing: 'ease-out' }
      : spring(settings);
  return element.animate(frames, { ...timing, ...options });
}

interface Flight {
  animation: Animation;
  settings: SpringSettings;
  /** Start velocity in lengths per second. */
  velocity: number;
  /** Distance from the target when it started, in pixels, per axis. */
  from: readonly number[];
}

const flights = new WeakMap<Element, Map<string, Flight>>();

/** Where a running move is right now and how fast it is going, in pixels. Stops it. */
function takeOver(element: Element, property: string): { offset: number[]; speed: number[] } | undefined {
  const flight = flights.get(element)?.get(property);
  flights.get(element)?.delete(property);
  const { currentTime, playState } = flight?.animation ?? {};
  if (!flight || playState !== 'running' || typeof currentTime !== 'number') return undefined;
  const { position, speed } = springAt(currentTime / 1000, flight.settings, flight.velocity);
  flight.animation.cancel();
  return {
    offset: flight.from.map((distance) => distance * (1 - position)),
    speed: flight.from.map((distance) => -distance * speed),
  };
}

export interface TravelOptions {
  spring?: SpringName | SpringSettings;
  /** The resting value when it is not zero, for `height` and `width`. */
  rest?: number;
  /** Speed at the start, in pixels per second per axis, for something that was just thrown. */
  velocity?: readonly number[];
}

/**
 * Animates a length back to where it belongs, starting `distance` pixels away.
 * A move that is still running hands over its place and its speed, so changing
 * your mind halfway bends the path instead of breaking it.
 */
export function travel(
  element: Element,
  property: string,
  distance: readonly number[],
  { spring: choice = 'move', rest = 0, velocity: thrown }: TravelOptions = {},
): Animation | undefined {
  const running = takeOver(element, property);
  const from = distance.map((value, axis) => value + (running?.offset[axis] ?? 0));
  const length = Math.hypot(...from);
  if (length < 0.5 || prefersReducedMotion() || typeof element.animate !== 'function') return undefined;

  const settings = typeof choice === 'string' ? SPRINGS[choice] : choice;
  // Only the part of the old speed that points at the new target can be kept.
  const speed = thrown ?? running?.speed ?? [];
  const towards = speed.reduce((sum, value, axis) => sum + value * (from[axis] ?? 0), 0);
  const velocity = -towards / length ** 2;
  const write = (values: readonly number[]): string => values.map((value) => `${rest + value}px`).join(' ');
  const timing = spring(settings, velocity);
  const animation = element.animate({ [property]: [write(from), write(from.map(() => 0))] }, timing);

  const own = flights.get(element) ?? new Map<string, Flight>();
  own.set(property, { animation, settings, velocity, from });
  flights.set(element, own);
  return animation;
}

/**
 * Moves an element that has already been put in its new place, starting from
 * the old one. `offset` is the old place minus the new one.
 */
export function glideFrom(
  element: Element,
  { x = 0, y = 0 }: { x?: number; y?: number },
  options?: TravelOptions,
): Animation | undefined {
  return travel(element, 'translate', [x, y], options);
}
