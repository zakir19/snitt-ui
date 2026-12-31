import type { Frame } from './live.ts';

export interface SpringSettings {
  /** How far it overshoots, from 0 (not at all) to about 0.5 (rubber). */
  bounce: number;
  /** How long the main part of the movement feels, in milliseconds. */
  duration: number;
}

/** The same five springs as the CSS variables `--sp-press` to `--sp-loose`, and a slow one for things that follow. */
export const SPRINGS = {
  press: { bounce: 0, duration: 180 },
  move: { bounce: 0.15, duration: 340 },
  pop: { bounce: 0.25, duration: 300 },
  settle: { bounce: 0.08, duration: 420 },
  loose: { bounce: 0.3, duration: 360 },
  follow: { bounce: 0, duration: 700 },
} as const satisfies Record<string, SpringSettings>;

export type SpringName = keyof typeof SPRINGS;

export interface Spring {
  /** Where it is. */
  value: number;
  /** Where it wants to be. Change it at any time, the speed carries over. */
  target: number;
  /** Units per second. Add to it for a push. */
  speed: number;
  /** Moves on by one frame and returns the new value. A still frame jumps to the target. */
  step: (frame: Pick<Frame, 'delta' | 'still'>) => number;
  /** Puts it somewhere at once, without moving. */
  set: (value: number) => void;
  /** True when nobody could see it move any more. */
  readonly resting: boolean;
}

/** A number that behaves like a weight on a spring, for use inside `useFrame`. */
export function createSpring(value = 0, choice: SpringName | SpringSettings = 'move', precision = 0.001): Spring {
  const { bounce, duration } = typeof choice === 'string' ? SPRINGS[choice] : choice;
  const omega = (2 * Math.PI) / (duration / 1000);
  const damping = Math.min(1, 1 - bounce);
  const spring: Spring = {
    value,
    target: value,
    speed: 0,
    step({ delta, still }) {
      if (still) spring.set(spring.target);
      else if (!spring.resting) {
        // Solved exactly, so a slow frame cannot make it explode.
        const offset = spring.value - spring.target;
        const pull = damping * omega;
        const decay = Math.exp(-pull * delta);
        if (damping === 1) {
          const slope = spring.speed + omega * offset;
          spring.value = spring.target + decay * (offset + slope * delta);
          spring.speed = decay * (slope - omega * (offset + slope * delta));
        } else {
          const wave = omega * Math.sqrt(1 - damping ** 2);
          const side = (spring.speed + pull * offset) / wave;
          const cos = Math.cos(wave * delta);
          const sin = Math.sin(wave * delta);
          spring.value = spring.target + decay * (offset * cos + side * sin);
          spring.speed = decay * (wave * (side * cos - offset * sin) - pull * (offset * cos + side * sin));
        }
        if (spring.resting) spring.set(spring.target);
      }
      return spring.value;
    },
    set(next) {
      spring.value = next;
      spring.target = next;
      spring.speed = 0;
    },
    get resting() {
      return Math.abs(spring.value - spring.target) < precision && Math.abs(spring.speed) < precision * 10;
    },
  };
  return spring;
}

const TIMINGS: Record<Exclude<SpringName, 'follow'>, string> = {
  press: '--sp-press',
  move: '--sp-move',
  pop: '--sp-pop',
  settle: '--sp-settle',
  loose: '--sp-loose',
};

/** Everything that changes place, size or shape. */
const MOVING = /^(?:translate|scale|rotate|transform|offset|clipPath|filter|width|height|left|right|top|bottom|inset|margin|padding|strokeDash|d$)/;

export interface AnimateOptions extends Omit<KeyframeAnimationOptions, 'duration' | 'easing'> {
  /** One of the five springs. */
  spring?: Exclude<SpringName, 'follow'>;
  /** A fixed time in milliseconds instead, with `easing`. */
  duration?: number;
  easing?: string;
}

/**
 * `element.animate()` with a spring. When the system asks for less motion, only
 * fades and colours are left.
 */
export function animate(element: Element | null | undefined, keyframes: PropertyIndexedKeyframes, { spring = 'move', duration, easing, ...options }: AnimateOptions = {}): Animation | undefined {
  if (!element) return undefined;
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const calm = Object.fromEntries(Object.entries(keyframes).filter(([property]) => !MOVING.test(property)));
    return Object.keys(calm).length ? element.animate(calm, { ...options, duration: 150, easing: 'ease-out' }) : undefined;
  }
  if (duration !== undefined) return element.animate(keyframes, { ...options, duration, easing: easing ?? 'ease-out' });
  const [time = '400ms', ...curve] = getComputedStyle(element).getPropertyValue(TIMINGS[spring]).trim().split(' ');
  return element.animate(keyframes, { ...options, duration: Number.parseFloat(time), easing: easing ?? (curve.join(' ') || 'ease-out') });
}
