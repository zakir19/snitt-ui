/** Outlines for the `d` of a path. */

export type Point = readonly [x: number, y: number];

const n = (value: number): string => String(Math.round(value * 100) / 100);

/** Straight from point to point. A missing point breaks the line instead of drawing a guess. */
export function line(points: readonly (Point | null)[], curve: 'straight' | 'smooth' | 'step' = 'straight'): string {
  const runs: Point[][] = [[]];
  for (const point of points) {
    if (point) runs.at(-1)?.push(point);
    else if (runs.at(-1)?.length) runs.push([]);
  }
  return runs
    .filter((run) => run.length)
    .map((run) => (curve === 'smooth' ? smooth(run) : curve === 'step' ? step(run) : `M${run.map(([x, y]) => `${n(x)} ${n(y)}`).join('L')}`))
    .join('');
}

function step(points: readonly Point[]): string {
  return points
    .map(([x, y], index) => {
      const before = points[index - 1];
      if (!before) return `M${n(x)} ${n(y)}`;
      return `H${n((before[0] + x) / 2)}V${n(y)}H${n(x)}`;
    })
    .join('');
}

/** Rounded without ever going above or below the numbers, so no false peaks. */
function smooth(points: readonly Point[]): string {
  const [first] = points;
  if (!first) return '';
  if (points.length < 3) return `M${points.map(([x, y]) => `${n(x)} ${n(y)}`).join('L')}`;
  const slopes = points.slice(1).map(([x, y], index) => {
    const [px, py] = points[index] as Point;
    return (y - py) / (x - px || 1e-9);
  });
  const tangents = points.map((_, index) => {
    const before = slopes[index - 1];
    const after = slopes[index];
    if (before === undefined) return after ?? 0;
    if (after === undefined) return before;
    if (before * after <= 0) return 0;
    return (2 * before * after) / (before + after);
  });
  return points.slice(1).reduce((path, [x, y], index) => {
    const [px, py] = points[index] as Point;
    const third = (x - px) / 3;
    return `${path}C${n(px + third)} ${n(py + third * (tangents[index] ?? 0))} ${n(x - third)} ${n(y - third * (tangents[index + 1] ?? 0))} ${n(x)} ${n(y)}`;
  }, `M${n(first[0])} ${n(first[1])}`);
}

/** The surface between two lines. Both go from left to right. */
export function area(top: readonly Point[], bottom: readonly Point[], curve: 'straight' | 'smooth' | 'step' = 'straight'): string {
  if (!top.length) return '';
  const back = line([...bottom].reverse(), curve);
  return `${line(top, curve)}L${back.slice(1)}Z`;
}

/** A bar with round corners only at the end that carries the value. */
export function bar(x: number, y: number, width: number, height: number, radius: number, end: 'top' | 'bottom' | 'left' | 'right' = 'top'): string {
  const w = Math.max(0, width);
  const h = Math.max(0, height);
  const r = Math.min(radius, end === 'top' || end === 'bottom' ? w / 2 : h / 2, end === 'top' || end === 'bottom' ? h : w);
  const [a, b, c, d] = {
    top: [r, r, 0, 0],
    right: [0, r, r, 0],
    bottom: [0, 0, r, r],
    left: [r, 0, 0, r],
  }[end] as [number, number, number, number];
  const turn = (size: number, dx: number, dy: number): string => (size ? `a${n(size)} ${n(size)} 0 0 1 ${n(dx)} ${n(dy)}` : '');
  return `M${n(x + a)} ${n(y)}H${n(x + w - b)}${turn(b, b, b)}V${n(y + h - c)}${turn(c, -c, c)}H${n(x + d)}${turn(d, -d, -d)}V${n(y + a)}${turn(a, a, -a)}Z`;
}

/** A place on a circle. Angles start at the top and go clockwise, in turns from 0 to 1. */
export function onCircle(angle: number, radius: number, x = 0, y = 0): Point {
  const radians = angle * 2 * Math.PI;
  return [x + Math.sin(radians) * radius, y - Math.cos(radians) * radius];
}

/** A slice of a ring around 0, 0. Angles in turns, `gap` in pixels between neighbours. */
export function ring(from: number, to: number, inner: number, outer: number, gap = 0): string {
  // A gap that is as wide on the inside as on the outside, like a cut.
  const side = (radius: number): number => (radius > 0 ? gap / 2 / (2 * Math.PI * radius) : 0);
  if (to - from >= 0.9999) {
    const circle = (radius: number, sweep: 0 | 1): string => `M0 ${n(-radius)}A${n(radius)} ${n(radius)} 0 1 ${sweep} 0 ${n(radius)}A${n(radius)} ${n(radius)} 0 1 ${sweep} 0 ${n(-radius)}Z`;
    return circle(outer, 1) + (inner > 0 ? circle(inner, 0) : '');
  }
  const a0 = from + side(outer);
  const a1 = Math.max(a0, to - side(outer));
  const b0 = from + side(inner);
  const b1 = Math.max(b0, to - side(inner));
  const large = (start: number, end: number): 0 | 1 => (end - start > 0.5 ? 1 : 0);
  const write = ([x, y]: Point): string => `${n(x)} ${n(y)}`;
  return `M${write(onCircle(a0, outer))}A${n(outer)} ${n(outer)} 0 ${large(a0, a1)} 1 ${write(onCircle(a1, outer))}${
    inner > 0 ? `L${write(onCircle(b1, inner))}A${n(inner)} ${n(inner)} 0 ${large(b0, b1)} 0 ${write(onCircle(b0, inner))}` : 'L0 0'
  }Z`;
}

/** A band that flows from one upright edge to another, as in a Sankey diagram. */
export function flow([x0, top0]: Point, [x1, top1]: Point, height0: number, height1 = height0): string {
  const middle = (x0 + x1) / 2;
  return `M${n(x0)} ${n(top0)}C${n(middle)} ${n(top0)} ${n(middle)} ${n(top1)} ${n(x1)} ${n(top1)}V${n(top1 + height1)}C${n(middle)} ${n(top1 + height1)} ${n(middle)} ${n(top0 + height0)} ${n(x0)} ${n(top0 + height0)}Z`;
}

/** Puts rows of numbers on top of each other. Gives `[from, to]` per row and key. */
export function stack(rows: readonly (readonly number[])[], mode: 'zero' | 'share' | 'middle' = 'zero'): [number, number][][] {
  return rows.map((row) => {
    const total = row.reduce((sum, value) => sum + value, 0);
    let from = mode === 'middle' ? -total / 2 : 0;
    return row.map((value) => {
      const size = mode === 'share' ? value / (total || 1) : value;
      const piece: [number, number] = [from, from + size];
      from += size;
      return piece;
    });
  });
}
