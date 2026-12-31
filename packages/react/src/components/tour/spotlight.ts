/**
 * The hole in the dimmed page. It is one element that springs towards wherever
 * its target is right now, so it keeps up with scrolling, resizing and a change
 * of mind halfway, and sits still on the target once it has arrived.
 */
import { prefersReducedMotion, SPRINGS } from '../../lib/motion.ts';

type Box = [x: number, y: number, width: number, height: number];

export interface Spotlight {
  /** Travels to an element, or closes to nothing in the middle of the screen. */
  aim: (element: Element | null) => void;
  /** Measures again, for a change nobody announced. */
  wake: () => void;
  /** Opens back out to the whole screen. */
  release: () => void;
  destroy: () => void;
}

/** A little larger than the screen, so its corners and its edge are out of sight. */
const whole = (): Box => [-24, -24, window.innerWidth + 48, window.innerHeight + 48];

export function createSpotlight(hole: HTMLElement, spacing: number): Spotlight {
  let element: Element | null = null;
  let released = false;
  let travelling = true;
  let box: Box = whole();
  let speed: Box = [0, 0, 0, 0];
  let frame = 0;
  let last: number | undefined;

  const goal = (): Box => {
    if (released) return whole();
    if (!element) return [window.innerWidth / 2, window.innerHeight / 2, 0, 0];
    const rect = element.getBoundingClientRect();
    return [rect.left - spacing, rect.top - spacing, rect.width + spacing * 2, rect.height + spacing * 2];
  };

  const write = (): void => {
    const [x, y, width, height] = box;
    hole.style.translate = `${x}px ${y}px`;
    hole.style.width = `${Math.max(0, width)}px`;
    hole.style.height = `${Math.max(0, height)}px`;
    hole.toggleAttribute('data-empty', !element && !released && width < 1);
    hole.toggleAttribute('data-travelling', travelling);
    dock();
  };

  /** On a phone the card sits at the bottom unless that would cover the target. */
  const dock = (): void => {
    const mover = document.querySelector<HTMLElement>('[data-slot=tour-positioner]');
    if (!mover || !element || released) return;
    const rect = element.getBoundingClientRect();
    const card = mover.offsetHeight + 16;
    const below = window.innerHeight - rect.bottom;
    const top = below < card && rect.top > below;
    mover.dataset.dock = top ? 'top' : 'bottom';
  };

  const tick = (time: number): void => {
    frame = 0;
    const to = goal();
    const { bounce, duration } = SPRINGS.settle;
    const omega = (2 * Math.PI) / (duration / 1000);
    const stiffness = omega ** 2;
    const damping = 2 * (1 - bounce) * omega;
    let left = Math.min(0.064, (time - (last ?? time - 16)) / 1000);
    last = time;
    if (travelling) {
      while (left > 0) {
        const step = Math.min(left, 0.004);
        for (let axis = 0; axis < 4; axis += 1) {
          speed[axis]! += (-stiffness * (box[axis]! - to[axis]!) - damping * speed[axis]!) * step;
          box[axis]! += speed[axis]! * step;
        }
        left -= step;
      }
      travelling = to.some((value, axis) => Math.abs(value - box[axis]!) > 0.5 || Math.abs(speed[axis]!) > 8);
    }
    if (!travelling) {
      box = to;
      speed = [0, 0, 0, 0];
      last = undefined;
    }
    write();
    if (travelling) frame = requestAnimationFrame(tick);
  };

  const wake = (): void => {
    if (!frame) frame = requestAnimationFrame(tick);
  };

  const go = (): void => {
    // With less motion it is simply there.
    travelling = !prefersReducedMotion();
    if (!travelling) {
      box = goal();
      write();
      return;
    }
    wake();
  };

  const sizes = new ResizeObserver(wake);
  window.addEventListener('scroll', wake, { capture: true, passive: true });
  window.addEventListener('resize', wake);
  write();

  return {
    aim(next) {
      if (element) sizes.unobserve(element);
      element = next;
      released = false;
      if (element) sizes.observe(element);
      go();
    },
    wake,
    release() {
      released = true;
      go();
    },
    destroy() {
      cancelAnimationFrame(frame);
      sizes.disconnect();
      window.removeEventListener('scroll', wake, { capture: true });
      window.removeEventListener('resize', wake);
    },
  };
}
