import { useSyncExternalStore } from 'react';

/**
 * Plays every animation on the page slower, so you can see what it does. It
 * sets the playback rate the browser already has, and leaves the components
 * alone.
 */
export const SPEEDS = [1, 0.25, 0.1] as const;
export type Speed = (typeof SPEEDS)[number];

let speed: Speed = 1;
const listeners = new Set<() => void>();

/** Scroll-driven animations have no speed of their own. */
function slow(animation: Animation): void {
  if (animation.timeline === document.timeline && animation.playbackRate !== speed) animation.updatePlaybackRate(speed);
}

const slowAll = (): void => document.getAnimations().forEach(slow);

let native: typeof Element.prototype.animate | undefined;

/** CSS transitions announce themselves. Animations started from code do not, so those are caught where they start. */
function install(): void {
  if (native) return;
  native = Element.prototype.animate;
  const start = native;
  Element.prototype.animate = function animate(...parameters) {
    const animation = start.apply(this, parameters);
    if (speed !== 1) slow(animation);
    return animation;
  };
  for (const type of ['transitionrun', 'animationstart'] as const) {
    document.addEventListener(type, () => speed !== 1 && slowAll(), { capture: true, passive: true });
  }
}

export function setSpeed(next: Speed): void {
  install();
  speed = next;
  slowAll();
  for (const listener of listeners) listener();
}

export function useSpeed(): Speed {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => speed,
    () => 1,
  );
}
