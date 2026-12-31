'use client';

import { useId, useState, type ComponentProps, type KeyboardEvent, type PointerEvent } from 'react';
import { useTween } from '../kit/chart.tsx';
import { formatNumber } from '../kit/scale.ts';
import { line, type Point } from '../kit/shape.ts';
import { Style, classes } from '../kit/style.tsx';

// lint-ok: physical - a map and its sections keep their sides
const css = `
.sp-section-cut{display:grid;gap:6px;width:100%;max-width:440px;color:var(--sp-ink);direction:ltr;font-variant-numeric:tabular-nums}
.sp-section-cut-out{font-size:13px;line-height:1.4;color:var(--sp-quiet)}
.sp-section-cut-out b{display:block;font-size:24px;line-height:1.2;font-weight:750;letter-spacing:-.02em;color:var(--sp-ink)}
.sp-section-cut>svg{width:100%;height:auto;overflow:visible}
.sp-section-cut text{fill:var(--sp-quiet);font-size:12px}
.sp-section-cut .sp-section-cut-end{fill:var(--sp-ink);font-weight:750}
.sp-section-cut-land{fill:var(--sp-1)}
.sp-section-cut-contour{fill:none;stroke:var(--sp-1);stroke-width:1;stroke-linejoin:round}
.sp-section-cut-profile{stroke:var(--sp-ink);stroke-width:2;stroke-linejoin:round}
.sp-section-cut-hatch{stroke:var(--sp-edge);stroke-width:1}
.sp-section-cut-line{stroke:var(--sp-ink);stroke-width:1.5;stroke-dasharray:7 3 2 3;transition:translate var(--sp-press)}
.sp-section-cut-spot{fill:var(--sp-card);stroke:var(--sp-ink);stroke-width:2.5;transition:translate var(--sp-press)}
.sp-section-cut-hit{fill:transparent;cursor:crosshair;touch-action:none;outline-offset:2px}
@media (prefers-reduced-motion:reduce){.sp-section-cut-line,.sp-section-cut-spot{transition:none}}
@media (forced-colors:active){.sp-section-cut-contour,.sp-section-cut-profile,.sp-section-cut-line{stroke:CanvasText}}
`;

export interface SectionCutProps extends Omit<ComponentProps<'figure'>, 'children'> {
  /** What the chart shows, in words. */
  label: string;
  /** Names of the rows, such as days. */
  rows: readonly string[];
  /** Names of the columns, such as hours. */
  columns: readonly string[];
  /** One list of values per row, one value per column. */
  values: readonly (readonly number[])[];
  /** What a value counts. */
  unit: string;
}

const MAP = { left: 34, top: 100, width: 204, height: 168 };
/** Height of a full profile, the same for both sections. */
const RELIEF = 62;

/** Marching squares: the part of one little square that stands above a level. */
function above(corners: readonly [Point, number][], level: number): { fill: Point[]; edge: Point[] } {
  const fill: Point[] = [];
  const edge: Point[] = [];
  corners.forEach(([point, value], i) => {
    const [next, after] = corners[(i + 1) % corners.length] as [Point, number];
    if (value >= level) fill.push(point);
    if (value >= level !== after >= level) {
      const t = (level - value) / (after - value);
      const cross: Point = [point[0] + (next[0] - point[0]) * t, point[1] + (next[1] - point[1]) * t];
      fill.push(cross);
      edge.push(cross);
    }
  });
  return { fill, edge };
}

/** Outlines of everything above each level, on a grid made finer so the contours run smoothly. */
function contours(values: readonly (readonly number[])[], levels: readonly number[]): { fill: string; edge: string }[] {
  const [deep, wide] = [values.length, values[0]?.length ?? 0];
  const fine = 5;
  const [nx, ny] = [wide * fine, deep * fine];
  const at = (i: number, j: number): number => {
    const u = Math.max(0, Math.min(wide - 1, (i / nx) * wide - 0.5));
    const v = Math.max(0, Math.min(deep - 1, (j / ny) * deep - 0.5));
    const [c, r] = [Math.min(wide - 2, Math.floor(u)), Math.min(deep - 2, Math.floor(v))];
    const mix = (row: number): number => (values[row]?.[c] ?? 0) * (1 - (u - c)) + (values[row]?.[c + 1] ?? 0) * (u - c);
    return mix(r) * (1 - (v - r)) + mix(r + 1) * (v - r);
  };
  const point = (i: number, j: number): [Point, number] => [[MAP.left + (i / nx) * MAP.width, MAP.top + (j / ny) * MAP.height], at(i, j)];
  return levels.map((level) => {
    let fill = '';
    let edge = '';
    for (let j = 0; j < ny; j += 1)
      for (let i = 0; i < nx; i += 1) {
        const part = above([point(i, j), point(i + 1, j), point(i + 1, j + 1), point(i, j + 1)], level);
        if (part.fill.length > 2) fill += `${line(part.fill)}Z`;
        if (part.edge.length > 1) edge += line(part.edge.slice(0, 2));
      }
    return { fill, edge };
  });
}

/** Days against hours as a height map. Drag across it and the two section lines raise the profile of that day and that hour beside the map. */
export function SectionCut({ label, rows, columns, values, unit, className, ...props }: SectionCutProps) {
  const id = useId();
  const [[column, row], setSpot] = useState<[number, number]>([Math.floor(columns.length * 0.35), Math.floor(rows.length * 0.3)]);
  const most = Math.max(1, ...values.flat());
  const lands = contours(values, [0.2, 0.36, 0.52, 0.68, 0.84].map((share) => share * most));
  const day = useTween(values[row] ?? [], 'move');
  const hour = useTween(values.map((list) => list[column] ?? 0), 'move');
  const x = (i: number): number => MAP.left + ((i + 0.5) / (columns.length || 1)) * MAP.width;
  const y = (j: number): number => MAP.top + ((j + 0.5) / (rows.length || 1)) * MAP.height;
  const value = values[row]?.[column] ?? 0;
  const said = `${rows[row]} at ${columns[column]}: ${formatNumber(value)} ${unit}`;

  const move = (nextColumn: number, nextRow: number): void => setSpot([Math.max(0, Math.min(columns.length - 1, nextColumn)), Math.max(0, Math.min(rows.length - 1, nextRow))]);
  const look = (event: PointerEvent<SVGRectElement>): void => {
    if (event.type === 'pointermove' && !event.currentTarget.hasPointerCapture(event.pointerId)) return;
    if (event.type === 'pointerdown') event.currentTarget.setPointerCapture(event.pointerId);
    const box = event.currentTarget.getBoundingClientRect();
    move(Math.floor(((event.clientX - box.left) / box.width) * columns.length), Math.floor(((event.clientY - box.top) / box.height) * rows.length));
  };
  const keys = (event: KeyboardEvent): void => {
    const step = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[event.key];
    if (!step) return;
    event.preventDefault();
    move(column + (step[0] ?? 0), row + (step[1] ?? 0));
  };

  const top: Point[] = [[MAP.left, 86 - ((day[0] ?? 0) / most) * RELIEF], ...day.map((v, i): Point => [x(i), 86 - (v / most) * RELIEF]), [MAP.left + MAP.width, 86 - ((day.at(-1) ?? 0) / most) * RELIEF]];
  const base = MAP.left + MAP.width + 10;
  const side: Point[] = [[base + ((hour[0] ?? 0) / most) * RELIEF, MAP.top], ...hour.map((v, j): Point => [base + (v / most) * RELIEF, y(j)]), [base + ((hour.at(-1) ?? 0) / most) * RELIEF, MAP.top + MAP.height]];
  const sections = [`${line(top, 'smooth')}V86H${MAP.left}Z`, `${line(side)}H${base}V${MAP.top}Z`];

  return (
    <>
      <Style name="section-cut">{css}</Style>
      <figure aria-label={label} {...props} className={classes('sp sp-section-cut', className)}>
        <p className="sp-section-cut-out" role="status">
          <b>{`${formatNumber(value)} ${unit}`}</b>
          {`${rows[row]} at ${columns[column]}`}
        </p>
        <svg viewBox="0 0 306 288">
          <g aria-hidden="true">
            <pattern id={id} width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
              <line className="sp-section-cut-hatch" y2="5" />
            </pattern>
            {sections.map((d, i) => (
              <path key={i} className="sp-section-cut-profile" d={d} fill={`url(#${id})`} />
            ))}
            <rect x={MAP.left} y={MAP.top} width={MAP.width} height={MAP.height} fill="var(--sp-card)" />
            {lands.map(({ fill, edge }, i) => (
              <g key={i}>
                <path className="sp-section-cut-land" d={fill} opacity={i ? 0.2 : 0.12} />
                <path className="sp-section-cut-contour" d={edge} />
              </g>
            ))}
            <rect x={MAP.left} y={MAP.top} width={MAP.width} height={MAP.height} fill="none" stroke="var(--sp-edge)" />
            <line className="sp-section-cut-line" x1={MAP.left - 6} x2={MAP.left + MAP.width + 4} y1={0} y2={0} style={{ translate: `0 ${y(row)}px` }} />
            <line className="sp-section-cut-line" x1={0} x2={0} y1={MAP.top - 6} y2={MAP.top + MAP.height + 4} style={{ translate: `${x(column)}px 0` }} />
            <circle className="sp-section-cut-spot" r="5" style={{ translate: `${x(column)}px ${y(row)}px` }} />
            {rows.map((name, j) => (
              <text key={name} x={MAP.left - 9} y={y(j) + 4} textAnchor="end" className={j === row ? 'sp-section-cut-end' : undefined}>
                {name.slice(0, 3)}
              </text>
            ))}
            {columns.map((name, i) =>
              i % 3 ? null : (
                <text key={name} x={x(i)} y={MAP.top + MAP.height + 17} textAnchor="middle">
                  {name}
                </text>
              ),
            )}
            {/* The name rides just above its own profile. */}
            <text x={MAP.left} y={86 - (Math.max(...(values[row] ?? [0])) / most) * RELIEF - 8}>{`${rows[row]}, hour by hour`}</text>
            <text x={base} y={MAP.top - 8}>{`At ${columns[column]}`}</text>
          </g>
          <rect
            className="sp-section-cut-hit"
            data-grab=""
            x={MAP.left}
            y={MAP.top}
            width={MAP.width}
            height={MAP.height}
            role="slider"
            tabIndex={0}
            aria-label={`${label}. Arrow keys move the section lines`}
            aria-valuemin={0}
            aria-valuemax={most}
            aria-valuenow={value}
            aria-valuetext={said}
            onPointerDown={look}
            onPointerMove={look}
            onKeyDown={keys}
          />
        </svg>
        <div className="sp-sr">
          <table>
            <caption>{label}</caption>
            <thead>
              <tr>
                <th scope="col">Day</th>
                {columns.map((name) => (
                  <th key={name} scope="col">{name}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((name, j) => (
                <tr key={name}>
                  <th scope="row">{name}</th>
                  {columns.map((hourName, i) => (
                    <td key={hourName}>{values[j]?.[i]}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </figure>
    </>
  );
}
