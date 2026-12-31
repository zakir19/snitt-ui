/** From numbers to places. Small, plain functions, so a chart needs no chart library. */

export interface Scale {
  (value: number): number;
  /** Back from a place to a number. */
  invert: (place: number) => number;
  domain: readonly [number, number];
  /** Round numbers inside the domain. */
  ticks: (count?: number) => number[];
}

/** Smallest and largest number, leaving out what is missing. */
export function extent(values: Iterable<number | null | undefined>): [number, number] {
  let low = Infinity;
  let high = -Infinity;
  for (const value of values) {
    if (value == null || Number.isNaN(value)) continue;
    if (value < low) low = value;
    if (value > high) high = value;
  }
  return low > high ? [0, 1] : [low, high];
}

/** The 1, 2 or 5 that gives about `count` steps. */
function stepFor(low: number, high: number, count: number): number {
  const rough = Math.abs(high - low) / Math.max(1, count) || 1;
  const power = 10 ** Math.floor(Math.log10(rough));
  const share = rough / power;
  return power * (share >= 7.5 ? 10 : share >= 3.5 ? 5 : share >= 1.5 ? 2 : 1);
}

const tidy = (value: number): number => Number(value.toPrecision(12));

/** Round numbers from low to high. */
export function ticks(low: number, high: number, count = 5): number[] {
  const step = stepFor(low, high, count);
  const first = Math.ceil(low / step - 1e-9);
  const last = Math.floor(high / step + 1e-9);
  return Array.from({ length: Math.max(0, last - first + 1) }, (_, index) => tidy((first + index) * step));
}

/** Widens a domain to round numbers. Bars need `zero`: without it their lengths lie. */
export function nice([low, high]: readonly [number, number], { count = 5, zero = false } = {}): [number, number] {
  let from = zero ? Math.min(0, low) : low;
  let to = zero ? Math.max(0, high) : high;
  if (from === to) to = from + (Math.abs(from) || 1);
  const step = stepFor(from, to, count);
  from = tidy(Math.floor(from / step + 1e-9) * step);
  to = tidy(Math.ceil(to / step - 1e-9) * step);
  return [from, to];
}

export function linear(domain: readonly [number, number], range: readonly [number, number]): Scale {
  const [low, high] = domain;
  const [start, end] = range;
  const span = high - low || 1;
  const scale = ((value: number) => start + ((value - low) / span) * (end - start)) as Scale;
  scale.invert = (place) => low + ((place - start) / (end - start || 1)) * span;
  scale.domain = domain;
  scale.ticks = (count) => ticks(low, high, count);
  return scale;
}

/** For numbers that grow by multiplying. The domain has to stay above zero. */
export function log(domain: readonly [number, number], range: readonly [number, number]): Scale {
  const inner = linear([Math.log10(domain[0]), Math.log10(domain[1])], range);
  const scale = ((value: number) => inner(Math.log10(value))) as Scale;
  scale.invert = (place) => 10 ** inner.invert(place);
  scale.domain = domain;
  scale.ticks = () => {
    const first = Math.ceil(Math.log10(domain[0]) - 1e-9);
    const last = Math.floor(Math.log10(domain[1]) + 1e-9);
    return Array.from({ length: Math.max(0, last - first + 1) }, (_, index) => 10 ** (first + index));
  };
  return scale;
}

/** For areas: twice the value is twice the surface, not twice the radius. */
export function root(highest: number, largest: number): (value: number) => number {
  return (value) => Math.sqrt(Math.max(0, value) / (highest || 1)) * largest;
}

export interface Band {
  (index: number): number;
  /** Width of one band without its gap. */
  size: number;
  /** From the start of one band to the start of the next. */
  step: number;
  /** The band at a place, kept inside the row. */
  at: (place: number) => number;
}

/** Equal places for a row of things. `gap` is the share of each step that stays empty. */
export function band(count: number, [start, end]: readonly [number, number], gap = 0.2): Band {
  const step = (end - start) / Math.max(1, count);
  const scale = ((index: number) => start + index * step + (step * gap) / 2) as Band;
  scale.size = step * (1 - gap);
  scale.step = step;
  scale.at = (place) => Math.max(0, Math.min(count - 1, Math.floor((place - start) / (step || 1))));
  return scale;
}

const formatters = new Map<string, Intl.NumberFormat>();

/** Numbers as people write them. The locale is fixed unless you pass one, so server and browser agree. */
export function formatNumber(value: number, options: Intl.NumberFormatOptions = {}, locale = 'en-US'): string {
  const key = locale + JSON.stringify(options);
  const formatter = formatters.get(key) ?? new Intl.NumberFormat(locale, options);
  formatters.set(key, formatter);
  return formatter.format(value);
}
