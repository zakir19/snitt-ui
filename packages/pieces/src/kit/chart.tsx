'use client';

import { useEffect, useEffectEvent, useLayoutEffect, useRef, useState, type ComponentProps, type KeyboardEvent, type PointerEvent, type ReactNode, type RefObject } from 'react';
import { useFrame, useSeen, useSize } from './live.ts';
import type { Point } from './shape.ts';
import { createSpring, type Spring, type SpringName, type SpringSettings } from './spring.ts';
import { Style, classes } from './style.tsx';

const css = `
.sp-chart{position:relative;width:100%;color:var(--sp-ink);font-variant-numeric:tabular-nums;direction:ltr}
.sp-chart-plot{position:relative}
.sp-chart-plot>svg{overflow:visible;width:100%}
.sp-chart text{fill:currentColor;font-size:12px}
.sp-chart .sp-axis text{fill:var(--sp-quiet)}
.sp-chart .sp-grid{stroke:var(--sp-line);stroke-width:1}
.sp-chart .sp-base{stroke:var(--sp-edge);stroke-width:1}
.sp-chart-hit{position:absolute;inset:0;border-radius:6px;touch-action:pan-y;cursor:crosshair}
.sp-chart-tip{position:absolute;top:0;left:0;z-index:1;pointer-events:none;width:max-content;max-width:min(240px,90%);padding:6px 10px;border-radius:8px;background:var(--sp-ink);color:var(--sp-paper);font-size:12px;line-height:1.45;transition:translate 140ms var(--sp-out),opacity 120ms}
.sp-chart-tip b{display:block;font-weight:600}
.sp-chart-tip[data-new]{transition:opacity 120ms}
.sp-chart-tip:empty{opacity:0}
.sp-chart-range{position:absolute;margin:0;padding:0;border-radius:8px;background:none;appearance:none;cursor:ew-resize;touch-action:pan-y}
.sp-chart-range::-webkit-slider-runnable-track{height:100%;background:none}
.sp-chart-range::-webkit-slider-thumb{width:1px;height:100%;appearance:none;opacity:0}
.sp-chart-range::-moz-range-track{height:100%;background:none}
.sp-chart-range::-moz-range-thumb{width:1px;height:100%;border:0;opacity:0}
.sp-key{display:flex;flex-wrap:wrap;gap:4px 16px;font-size:13px;color:var(--sp-quiet)}
.sp-key>*{display:inline-flex;align-items:center;gap:6px}
.sp-key i{width:10px;height:10px;border-radius:3px;background:var(--c);flex:none}
@media (prefers-reduced-motion:reduce){.sp-chart-tip{transition:opacity 120ms}}
@media (forced-colors:active){.sp-key i{forced-color-adjust:none}.sp-chart-tip{border:1px solid}}
`;

export interface Margin {
  top: number;
  right: number;
  bottom: number;
  left: number;
}

export interface Plot {
  /** Size of the whole drawing. */
  width: number;
  height: number;
  /** Edges of the area for the data, inside the margins. */
  left: number;
  right: number;
  top: number;
  bottom: number;
  /** The point someone looks at, by pointer or keyboard. */
  active: number | null;
  /** True once the chart has been on screen. */
  seen: boolean;
}

export interface Explore {
  /** How many points there are to walk through. */
  count: number;
  /** Where a point sits, for the tooltip. */
  at: (index: number) => Point;
  /** What a point says, in one plain sentence. Read out while walking with the arrow keys. */
  text: (index: number) => string;
  /** What the tooltip shows. The text, when left out. */
  tip?: (index: number) => ReactNode;
  /** Which point belongs to a place. The nearest from left to right, when left out. */
  find?: (x: number, y: number) => number | null;
  /** Called when someone goes to another point, and with null when they leave. For a sound, or a second drawing. */
  onActive?: (index: number | null) => void;
}

export interface ChartProps extends Omit<ComponentProps<'figure'>, 'children' | 'ref'> {
  /** What the chart shows, in words. */
  label: string;
  /** The numbers as a table, for screen readers and for whoever wants to check. */
  table: { columns: readonly string[]; rows: readonly (readonly (string | number)[])[] };
  height?: number;
  margin?: Partial<Margin>;
  /** Lets people look at single points with a pointer, a finger or the arrow keys. */
  explore?: (plot: Plot) => Explore;
  /** Draws the inside of the svg. */
  children: (plot: Plot) => ReactNode;
  /** Real buttons and handles on top of the drawing, such as a line people drag. Place them with the numbers of `plot`. */
  overlay?: (plot: Plot) => ReactNode;
  /** Goes above the drawing: a title, a legend, a number that follows the pointer. */
  before?: (plot: Plot) => ReactNode;
  /** Goes under the drawing: a slider to play it back, a row of filters. */
  after?: (plot: Plot) => ReactNode;
  /** The width the server draws with. */
  initialWidth?: number;
}

const clamp = (value: number, low: number, high: number): number => Math.max(low, Math.min(high, value));

/**
 * The frame every chart shares: its size, the walk through its points with a
 * pointer, a finger or the keyboard, the tooltip, and a real table of the
 * numbers for screen readers.
 */
export function Chart({ label, table, height = 240, margin, explore, children, overlay, before, after, initialWidth = 520, className, ...props }: ChartProps) {
  const plotBox = useRef<HTMLDivElement>(null);
  const tip = useRef<HTMLDivElement>(null);
  const { width } = useSize(plotBox, { width: initialWidth, height });
  const seen = useSeen(plotBox);
  const [active, setActive] = useState<number | null>(null);
  const { top = 12, right = 12, bottom = 28, left = 40 } = margin ?? {};
  const plot: Plot = { width, height, left, top, right: width - right, bottom: height - bottom, active, seen };
  const points = explore?.(plot);
  const current = points && active !== null && active < points.count ? active : null;
  const [x, y] = current === null || !points ? [0, 0] : points.at(current);

  const go = (index: number | null): void => {
    if (index === active) return;
    setActive(index);
    points?.onActive?.(index);
  };

  // Keeps the tooltip inside the chart. It jumps to its first place and glides from there.
  useLayoutEffect(() => {
    const element = tip.current;
    if (!element || current === null) return;
    const { offsetWidth, offsetHeight } = element;
    const above = y - offsetHeight - 12;
    element.style.translate = `${clamp(x - offsetWidth / 2, 0, Math.max(0, width - offsetWidth))}px ${above < -offsetHeight ? y + 16 : above}px`;
    const frame = requestAnimationFrame(() => element.removeAttribute('data-new'));
    return () => cancelAnimationFrame(frame);
  }, [current, x, y, width]);

  const look = ({ clientX, clientY, currentTarget }: PointerEvent<HTMLElement>): void => {
    if (!points?.count) return;
    const box = currentTarget.getBoundingClientRect();
    // The drawing may be scaled by a parent.
    const px = ((clientX - box.left) / (box.width || 1)) * width;
    const py = ((clientY - box.top) / (box.height || 1)) * height;
    if (points.find) return go(points.find(px, py));
    let best = 0;
    let least = Infinity;
    for (let index = 0; index < points.count; index += 1) {
      const distance = Math.abs(points.at(index)[0] - px);
      if (distance < least) [best, least] = [index, distance];
    }
    go(best);
  };

  const walk = (event: KeyboardEvent): void => {
    if (!points?.count) return;
    const last = points.count - 1;
    const from = current ?? 0;
    const page = Math.max(2, Math.round(points.count / 10));
    const to = {
      ArrowRight: from + 1,
      ArrowUp: from + 1,
      ArrowLeft: from - 1,
      ArrowDown: from - 1,
      PageUp: from + page,
      PageDown: from - page,
      Home: 0,
      End: last,
    }[event.key];
    if (event.key === 'Escape') go(null);
    if (to === undefined) return;
    event.preventDefault();
    go(clamp(to, 0, last));
  };

  return (
    <>
      <Style name="chart">{css}</Style>
      <figure aria-label={label} {...props} data-seen={seen} className={classes('sp sp-chart', className)}>
        {before?.({ ...plot, active: current })}
        <div className="sp-chart-plot" ref={plotBox}>
          <svg aria-hidden="true" height={height} viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="none">
            {children({ ...plot, active: current })}
          </svg>
          {points && points.count > 0 && (
            <div
              className="sp-chart-hit"
              role="slider"
              tabIndex={0}
              aria-label={`${label}, one point at a time`}
              aria-valuemin={0}
              aria-valuemax={points.count - 1}
              aria-valuenow={current ?? 0}
              aria-valuetext={points.text(current ?? 0)}
              onPointerMove={look}
              onPointerDown={look}
              onPointerLeave={() => go(null)}
              onKeyDown={walk}
              onFocus={(event) => event.currentTarget.matches(':focus-visible') && go(active ?? 0)}
              onBlur={() => go(null)}
            />
          )}
          {overlay?.({ ...plot, active: current })}
          {points && current !== null && (
            <div className="sp-chart-tip" ref={tip} data-new="" aria-hidden="true">
              {points.tip ? points.tip(current) : points.text(current)}
            </div>
          )}
        </div>
        {after?.({ ...plot, active: current })}
        <div className="sp-sr">
          <table>
            <caption>{label}</caption>
            <thead>
              <tr>
                {table.columns.map((column) => (
                  <th key={column} scope="col">
                    {column}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {table.rows.map((row, index) => (
                <tr key={index}>
                  {row.map((cell, place) => (place === 0 ? <th key={place} scope="row">{cell}</th> : <td key={place}>{cell}</td>))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </figure>
    </>
  );
}

export interface Tick {
  at: number;
  label: string;
}

/** Labels along the bottom. It leaves some out when they would touch. */
export function AxisX({ plot, ticks, y = plot.bottom + 18 }: { plot: Plot; ticks: readonly Tick[]; y?: number }) {
  const longest = Math.max(1, ...ticks.map(({ label }) => label.length));
  const room = ticks.length > 1 ? Math.abs((ticks.at(-1)?.at ?? 0) - (ticks[0]?.at ?? 0)) / (ticks.length - 1) : Infinity;
  const every = Math.max(1, Math.ceil((longest * 7 + 10) / room));
  return (
    <g className="sp-axis" textAnchor="middle">
      {ticks.map(({ at, label }, index) =>
        index % every ? null : (
          <text key={index} x={at} y={y}>
            {label}
          </text>
        ),
      )}
    </g>
  );
}

/** Labels on the left with a quiet line across. The line at `base` is a little stronger. */
export function AxisY({ plot, ticks, base, lines = true }: { plot: Plot; ticks: readonly Tick[]; base?: number; lines?: boolean }) {
  return (
    <g className="sp-axis" textAnchor="end">
      {ticks.map(({ at, label }) => (
        <g key={label}>
          {lines && <line className={at === base ? 'sp-base' : 'sp-grid'} x1={plot.left} x2={plot.right} y1={at} y2={at} />}
          <text x={plot.left - 8} y={at} dy="0.32em">
            {label}
          </text>
        </g>
      ))}
    </g>
  );
}

/** Names of the series, each with its colour. */
export function Key({ items }: { items: readonly { name: string; color: string }[] }) {
  return (
    <div className="sp-key">
      {items.map(({ name, color }) => (
        <span key={name}>
          <i style={{ ['--c' as string]: color }} />
          {name}
        </span>
      ))}
    </div>
  );
}

/**
 * Numbers that travel to their new value. Draw with what comes back, and marks
 * move from where they were to where they belong when the data changes. New
 * numbers start at `from`. Pass the element they are drawn in as `target`, and
 * nothing is worked out while nobody can see it.
 */
export function useTween(values: readonly number[], settings: SpringName | SpringSettings = 'settle', from?: number, target?: RefObject<Element | null>): number[] {
  const [shown, setShown] = useState<number[]>(() => [...values]);
  const springs = useRef<Spring[]>([]);
  // Without an element of its own it follows the page: a hidden tab, a pause, less motion.
  const page = useRef<Element | null>(typeof document === 'undefined' ? null : document.documentElement);
  const wake = useFrame(target ?? page, (frame) => {
    if (!springs.current.length) return false;
    setShown(springs.current.map((spring) => spring.step(frame)));
    return springs.current.some((spring) => !spring.resting);
  });
  const key = values.join();
  const start = useEffectEvent(() => {
    springs.current = values.map((value, index) => {
      const spring = springs.current[index] ?? createSpring(from ?? value, settings, 0.01);
      spring.target = value;
      return spring;
    });
    wake();
  });
  useEffect(() => start(), [key]);
  return shown.length === values.length ? shown : [...values];
}
