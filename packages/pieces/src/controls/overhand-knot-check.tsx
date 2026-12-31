'use client';

import { useRef, useState, type ComponentProps, type ReactNode } from 'react';
import { useFrame } from '../kit/live.ts';
import { createSpring } from '../kit/spring.ts';
import { Style, classes } from '../kit/style.tsx';

const me = '.sp-overhand-knot-check';

// The cord is a row of points, so any state can turn into any other. Ten on each tail, 45 in the middle.
const [TAIL, TURN] = [10, 45];
// Where the middle passes over itself, as ranges of points: the three crossings of an overhand knot.
const OVER = [
  [3, 8],
  [17, 23],
  [32, 37],
] as const;

type Point = readonly [number, number];
type Points = Point[];

/** An overhand knot is a trefoil cut open at the bottom, its two ends crossing and pulled apart. */
function knotted(wide: number, high: number): Points {
  const at = (t: number): Point => [60 + (Math.sin(t) + 2 * Math.sin(2 * t)) * wide, 31 - (Math.cos(t) - 2 * Math.cos(2 * t) + 0.4) * high];
  const middle: Points = Array.from({ length: TURN }, (_, index) => at(Math.PI + 0.5 + (index / (TURN - 1)) * (Math.PI * 2 - 1)));
  // Each tail is one curve from the edge that arrives heading the way the knot goes on.
  const tail = (edge: number, inward: number, end: Point, next: Point): Points =>
    Array.from({ length: TAIL }, (_, index) => {
      const t = index / TAIL;
      const lean = 9 / (Math.hypot(end[0] - next[0], end[1] - next[1]) || 1);
      const bend = [edge + inward * 30, 32, end[0] + (end[0] - next[0]) * lean, end[1] + (end[1] - next[1]) * lean] as const;
      const mix = (a: number, b: number, c: number, d: number): number => a * (1 - t) ** 3 + 3 * b * t * (1 - t) ** 2 + 3 * c * t * t * (1 - t) + d * t ** 3;
      return [mix(edge, bend[0], bend[2], end[0]), mix(32, bend[1], bend[3], end[1])] as const;
    });
  const [first, second] = [middle[0] ?? ([60, 32] as const), middle[1] ?? ([61, 32] as const)];
  const [last, before] = [middle[TURN - 1] ?? ([60, 32] as const), middle[TURN - 2] ?? ([59, 32] as const)];
  return [...tail(4, 1, first, second), ...middle, ...tail(116, -1, last, before).reverse()];
}

const LOOSE = knotted(9.5, 9);
const TIGHT = knotted(8.6, 6.1);
const SLACK: Points = LOOSE.map((_, index) => {
  const share = index / (LOOSE.length - 1);
  return [4 + share * 112, 31 + Math.sin(share * Math.PI) * 13];
});

/** The cord at `p`: 0 is slack, 1 a loose loop, 2 a tight knot. */
function cord(p: number): string[] {
  const [from, to, share] = p < 1 ? [SLACK, LOOSE, p] : [LOOSE, TIGHT, p - 1];
  const at = from.map(([x, y], index) => {
    const [tx, ty] = to[index] ?? [x, y];
    return `${(x + (tx - x) * share).toFixed(1)} ${(y + (ty - y) * share).toFixed(1)}`;
  });
  const line = (points: readonly string[]): string => `M${points.join('L')}`;
  const whole = line(at);
  const over = OVER.map(([first, last]) => line(at.slice(TAIL + first, TAIL + last + 1))).join('');
  return [whole, over, over, whole];
}

// lint-ok: physical - a knot is a drawing, the same in both directions
const css = `
${me}{display:inline-flex;align-items:center;gap:6px;min-height:64px;font-size:16px;font-weight:500}
${me}-box{position:relative;flex:none;width:120px;height:64px;direction:ltr}
${me} input{position:absolute;inset:0 30px;width:60px;height:64px;opacity:0}
${me} svg{overflow:visible;pointer-events:none}
${me}-frame{fill:var(--sp-card);stroke:var(--sp-edge);stroke-width:2;transition:stroke 200ms}
${me} input:checked~svg ${me}-frame{stroke:var(--sp-tone);stroke-width:2.5}
${me} input:focus-visible~svg ${me}-frame{stroke:var(--sp-ring);stroke-width:4}
${me}-cord{stroke:var(--sp-ink);stroke-width:4.5}
${me}-gap{stroke:var(--sp-card);stroke-width:8.5;stroke-linecap:butt}
${me}-over{stroke:var(--sp-ink);stroke-width:4.5}
${me}-gap,${me}-over{opacity:0;transition:opacity 80ms}
${me} input:checked~svg :is(${me}-gap,${me}-over){opacity:1;transition-delay:120ms}
${me}-twist{stroke:var(--sp-card);stroke-width:1;stroke-dasharray:2 5;opacity:.5}
@media (prefers-reduced-motion:reduce){${me}-frame,${me}-gap,${me}-over{transition:none}}
@media (forced-colors:active){${me}-frame,${me} input:checked~svg ${me}-frame{stroke:GrayText;fill:Canvas}${me}-cord,${me}-over{stroke:CanvasText}${me}-gap{stroke:Canvas}}
`;

export interface OverhandKnotCheckProps extends Omit<ComponentProps<'input'>, 'type' | 'children'> {
  /** What is being tied down. Stands beside the box and is its name. */
  children: ReactNode;
}

/**
 * A checkbox crossed by a slack cord. Ticking loops it over itself and pulls it
 * tight into a knot, and unticking loosens it back into a line.
 */
export function OverhandKnotCheck({ children, className, checked, defaultChecked, onChange, ...props }: OverhandKnotCheckProps) {
  const root = useRef<HTMLLabelElement>(null);
  const svg = useRef<SVGSVGElement>(null);
  const [own, setOwn] = useState(defaultChecked ?? false);
  const on = checked ?? own;
  // The path React renders stays the one it started with. From then on the spring writes it.
  const [start] = useState(() => cord(on ? 2 : 0));
  const [spring] = useState(() => createSpring(on ? 2 : 0, { bounce: 0.18, duration: 620 }));

  const wake = useFrame(root, (frame) => {
    spring.target = svg.current?.parentElement?.querySelector('input')?.checked ? 2 : 0;
    const d = cord(spring.step(frame));
    svg.current?.querySelectorAll('path').forEach((path, layer) => path.setAttribute('d', d[layer] ?? ''));
    return !spring.resting;
  });

  return (
    <>
      <Style name="overhand-knot-check">{css}</Style>
      <label ref={root} className={classes('sp sp-overhand-knot-check', className)}>
        <span className="sp-overhand-knot-check-box">
          <input
            {...props}
            type="checkbox"
            checked={checked}
            defaultChecked={defaultChecked}
            onChange={(event) => {
              setOwn(event.target.checked);
              onChange?.(event);
              wake();
            }}
          />
          <svg ref={svg} viewBox="0 0 120 64" width="120" height="64" fill="none" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <rect className="sp-overhand-knot-check-frame" x="34" y="6" width="52" height="52" rx="12" />
            {['cord', 'gap', 'over', 'twist'].map((layer, index) => (
              <path key={layer} className={`sp-overhand-knot-check-${layer}`} d={start[index]} />
            ))}
          </svg>
        </span>
        {children}
      </label>
    </>
  );
}
