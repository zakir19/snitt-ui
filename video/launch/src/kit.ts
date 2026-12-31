/** Time, springs and small sums. Nothing here remembers anything: a value depends on the time alone. */

export const BEAT = 28 / 60;
/** Seconds at a beat of the film. */
export const at = (beat: number): number => beat * BEAT;

export const clamp = (value: number, low = 0, high = 1): number => Math.min(high, Math.max(low, value));
export const mix = (from: number, to: number, share: number): number => from + (to - from) * share;

type Curve = (share: number) => number;
export const ease = {
  linear: (x) => x,
  in: (x) => x * x * x,
  out: (x) => 1 - (1 - x) ** 3,
  /** Fast start, long settle. For things that arrive. */
  settle: (x) => 1 - (1 - x) ** 5,
  /** For a camera, and for anything large. */
  travel: (x) => (x < 0.5 ? 16 * x ** 5 : 1 - (-2 * x + 2) ** 5 / 2),
  swing: (x) => (x < 0.5 ? 4 * x ** 3 : 1 - (-2 * x + 2) ** 3 / 2),
  sine: (x) => 0.5 - Math.cos(Math.PI * x) / 2,
} satisfies Record<string, Curve>;

/** From 0 to 1 between two moments. */
export const share = (t: number, from: number, long: number, curve: Curve = ease.settle): number => curve(clamp((t - from) / long));

export interface Spring {
  /** Seconds until the main part of the movement is over. */
  long: number;
  /** 0 does not go past its goal, 1 never stops. */
  bounce: number;
}
export const SPRING = {
  press: { long: 0.16, bounce: 0 },
  move: { long: 0.36, bounce: 0.16 },
  pop: { long: 0.34, bounce: 0.3 },
  settle: { long: 0.5, bounce: 0.08 },
  loose: { long: 0.42, bounce: 0.36 },
  heavy: { long: 0.75, bounce: 0.18 },
} satisfies Record<string, Spring>;

/** How far a spring has come, `t` seconds after it was let go. */
export function spring(t: number, { long, bounce }: Spring = SPRING.move): number {
  if (t <= 0) return 0;
  const speed = (2 * Math.PI) / long;
  const damp = 1 - bounce;
  if (damp >= 1) return 1 - Math.exp(-speed * t) * (1 + speed * t);
  const turn = speed * Math.sqrt(1 - damp * damp);
  return 1 - Math.exp(-damp * speed * t) * (Math.cos(turn * t) + ((damp * speed) / turn) * Math.sin(turn * t));
}

/** A value that is sent to a new goal several times: `[moment, goal, spring]`. */
export function path(t: number, steps: [moment: number, goal: number, spring?: Spring][]): number {
  let value = steps[0]![1];
  for (let index = 1; index < steps.length; index += 1) {
    const [moment, goal, kind] = steps[index]!;
    if (t <= moment) break;
    value += (goal - steps[index - 1]![1]) * spring(t - moment, kind);
  }
  return value;
}

/** Numbers that look random and are the same every time. */
export function chance(seed: number): number {
  const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}

export const hex = (color: string): [number, number, number] => {
  const value = Number.parseInt(color.slice(1), 16);
  return [(value >> 16) & 255, (value >> 8) & 255, value & 255];
};
export function blend(from: string, to: string, part: number): string {
  const [a, b] = [hex(from), hex(to)];
  return `rgb(${a.map((value, index) => Math.round(mix(value, b[index]!, clamp(part)))).join(' ')})`;
}

export type Sound =
  | 'cut' | 'bigcut' | 'knock' | 'click' | 'release' | 'tick' | 'key' | 'pop' | 'slide' | 'whoosh' | 'thud' | 'rise' | 'flip' | 'drop' | 'shut' | 'chime' | 'send';
export interface Cue {
  t: number;
  sound: Sound;
  gain?: number;
  pitch?: number;
  pan?: number;
  long?: number;
}
export const CUES: Cue[] = [];
/** Says that something can be heard at this moment. `sound/score.py` makes it. */
export const cue = (t: number, sound: Sound, more: Omit<Cue, 't' | 'sound'> = {}): void => void CUES.push({ t: Math.round(t * 1e4) / 1e4, sound, ...more });

export interface Scene {
  from: number;
  to: number;
  /** Live scenes hold parts of the library that run by themselves. */
  live?: boolean;
  /** Called with seconds of the film, for every drawn picture between `from` and `to`. */
  draw: (t: number) => void;
  /** Called when the film enters or leaves it. */
  show?: (isOn: boolean) => void | Promise<void>;
  /** How many pictures make one frame, where something is fast. */
  blur?: (t: number) => number;
}
