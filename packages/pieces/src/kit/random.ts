/**
 * Chance that comes out the same on the server and in the browser.
 * `Math.random()` in a render makes the two disagree.
 */
export function createRandom(seed = 1): () => number {
  let state = seed >>> 0 || 1;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let mixed = Math.imul(state ^ (state >>> 15), 1 | state);
    mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed;
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296;
  };
}

/** A number from 0 to 1 that belongs to a place. The same place always gives the same number. */
export function hash(x: number, y = 0): number {
  let mixed = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263);
  mixed = Math.imul(mixed ^ (mixed >>> 13), 1274126177);
  return ((mixed ^ (mixed >>> 16)) >>> 0) / 4294967296;
}

const ease = (t: number): number => t * t * (3 - 2 * t);
const mix = (from: number, to: number, t: number): number => from + (to - from) * t;

/** Smooth hills and valleys from 0 to 1. Close places give close numbers. */
export function noise(x: number, y = 0): number {
  const column = Math.floor(x);
  const row = Math.floor(y);
  const across = ease(x - column);
  return mix(
    mix(hash(column, row), hash(column + 1, row), across),
    mix(hash(column, row + 1), hash(column + 1, row + 1), across),
    ease(y - row),
  );
}
