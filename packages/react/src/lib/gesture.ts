/**
 * The physics of a drag: how fast it was going when let go, where it would have
 * ended up, and how a surface resists past its edge. Nothing here touches the
 * DOM or React.
 */
import { SPRINGS, type SpringName, type SpringSettings } from './motion.ts';

interface Sample {
  time: number;
  value: number;
}

/** Follows a value over the last tenth of a second, to know its speed on release. */
export class VelocityTracker {
  private samples: Sample[] = [];

  add(value: number, time = performance.now()): void {
    this.samples.push({ time, value });
    while (this.samples.length > 2 && time - (this.samples[0]?.time ?? 0) > 100) this.samples.shift();
  }

  /** Pixels per second. Zero when the finger rested before letting go. */
  read(now = performance.now()): number {
    const first = this.samples[0];
    const last = this.samples.at(-1);
    if (!first || !last || first === last || now - last.time > 50) return 0;
    return ((last.value - first.value) / (last.time - first.time)) * 1000;
  }

  reset(): void {
    this.samples = [];
  }
}

/** Where a flick would come to rest by itself, the way a scroll view slows down. */
export function project(value: number, velocity: number, deceleration = 0.998): number {
  return value + ((velocity / 1000) * deceleration) / (1 - deceleration);
}

export function nearest(value: number, points: readonly number[]): number {
  return points.reduce((best, point) => (Math.abs(point - value) < Math.abs(best - value) ? point : best), points[0] ?? value);
}

/** Follows the finger inside the limits, and gives way less and less outside them. */
export function rubberBand(value: number, min: number, max: number, size: number, pull = 0.55): number {
  if (value >= min && value <= max) return value;
  const limit = value < min ? min : max;
  const over = Math.abs(value - limit);
  const given = (1 - 1 / ((over * pull) / size + 1)) * size;
  return value < min ? min - given : max + given;
}

export interface SpringRun {
  stop: () => void;
}

export interface RunSpringOptions {
  from: number;
  to: number;
  /** Speed at the start, in units per second. */
  velocity?: number;
  spring?: SpringName | SpringSettings;
  onUpdate: (value: number) => void;
  onRest?: () => void;
}

/**
 * Runs a spring in JavaScript, frame by frame. Only for a value something else
 * has to follow, such as scroll position. To move an element, use `travel()`.
 */
export function runSpring({ from, to, velocity = 0, spring = 'move', onUpdate, onRest }: RunSpringOptions): SpringRun {
  const { bounce, duration } = typeof spring === 'string' ? SPRINGS[spring] : spring;
  const omega = (2 * Math.PI) / (duration / 1000);
  const stiffness = omega ** 2;
  const damping = 2 * (1 - bounce) * omega;
  let value = from;
  let speed = velocity;
  let last: number | undefined;
  let frame = 0;

  const tick = (time: number): void => {
    // A tab that was asleep must not wake up to one enormous step.
    let left = Math.min(0.064, (time - (last ?? time - 16)) / 1000);
    last = time;
    while (left > 0) {
      const step = Math.min(left, 0.004);
      speed += (-stiffness * (value - to) - damping * speed) * step;
      value += speed * step;
      left -= step;
    }
    if (Math.abs(value - to) < 0.1 && Math.abs(speed) < 5) {
      onUpdate(to);
      onRest?.();
      return;
    }
    onUpdate(value);
    frame = requestAnimationFrame(tick);
  };
  frame = requestAnimationFrame(tick);
  return { stop: () => cancelAnimationFrame(frame) };
}
