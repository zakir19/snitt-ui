'use client';

import { useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import { AxisY, Chart, useTween, type ChartProps, type Plot } from '../kit/chart.tsx';
import { spotOn } from '../kit/pointer.ts';
import { extent, formatNumber, linear, nice } from '../kit/scale.ts';
import { line, type Point } from '../kit/shape.ts';
import { Style, classes } from '../kit/style.tsx';

// lint-ok: physical - a chart is always drawn left to right, so its margins are sides
const css = `
.sp-pleated-weeks-head{margin-bottom:8px;direction:initial}
.sp-pleated-weeks-head b{display:block;font-size:28px;line-height:1.15;letter-spacing:-.02em}
.sp-pleated-weeks-head span{color:var(--sp-quiet);font-size:13px}
.sp-pleated-weeks-face{fill:var(--sp-card);stroke:var(--sp-edge);stroke-width:1;stroke-linejoin:round}
.sp-pleated-weeks-shade{fill:var(--sp-ink)}
.sp-pleated-weeks-line{fill:none;stroke:var(--sp-1);stroke-width:2.25;stroke-linejoin:round;stroke-linecap:round}
.sp-pleated-weeks-dot{fill:var(--sp-1);stroke:var(--sp-card);stroke-width:2}
.sp-pleated-weeks .sp-pleated-weeks-value{font-weight:700;paint-order:stroke;stroke:var(--sp-card);stroke-width:4px;stroke-linejoin:round}
.sp-pleated-weeks-grab{position:absolute;inset:0;touch-action:pan-y;cursor:grab;border-radius:8px}
.sp-pleated-weeks-grab:active{cursor:grabbing}
@media (forced-colors:active){.sp-pleated-weeks-face{fill:Canvas;stroke:CanvasText}.sp-pleated-weeks-shade{display:none}}
`;

export interface PleatedWeeksProps extends Omit<ChartProps, 'table' | 'children' | 'explore' | 'overlay' | 'before' | 'margin'> {
  /** Weeks, oldest first, each with seven days from Monday. */
  weeks: readonly { name: string; days: readonly number[] }[];
  /** What a value counts, such as “orders”. */
  unit: string;
}

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const total = (days: readonly number[]): number => days.reduce((sum, value) => sum + value, 0);

/** A long series folded like a paper fan, every week edge on. Pull one week open flat while its neighbours stay pleated. */
export function PleatedWeeks({ weeks, unit, className, height = 260, ...props }: PleatedWeeksProps) {
  const last = weeks.length - 1;
  const [at, setAt] = useState(Math.max(0, last - 5));
  const [shown = at] = useTween([at], 'move');
  const drag = useRef<{ x: number; at: number; moved: boolean } | null>(null);
  const week = weeks[Math.round(at)];
  const domain = nice([0, extent(weeks.flatMap(({ days }) => days))[1]], { count: 4, zero: true });

  const fold = (plot: Plot) => {
    const width = plot.right - plot.left;
    const thin = Math.min(16, width / (weeks.length + 9));
    // Paper snaps from one fold to the next, so two weeks are only half open for a short moment.
    const inside = Math.max(0, Math.min(last, shown));
    const past = Math.max(0, Math.min(1, ((inside % 1) - 0.3) / 0.4));
    const turn = past * past * (3 - 2 * past);
    const open = weeks.map((_, index) => (index === Math.floor(inside) ? 1 - turn : index === Math.floor(inside) + 1 ? turn : 0));
    const starts = [plot.left];
    open.forEach((share) => starts.push((starts.at(-1) ?? 0) + thin + share * (width - thin * weeks.length)));
    return { open, starts, thin };
  };
  const go = (next: number): void => setAt(Math.max(0, Math.min(last, next)));
  const key = (event: KeyboardEvent): void => {
    const to = { ArrowRight: at + 1, ArrowUp: at + 1, ArrowLeft: at - 1, ArrowDown: at - 1, PageUp: at + 4, PageDown: at - 4, Home: 0, End: last }[event.key];
    if (to === undefined) return;
    event.preventDefault();
    go(Math.round(to));
  };
  const says = `${week?.name}: ${formatNumber(total(week?.days ?? []))} ${unit}. ${week?.days.map((value, day) => `${DAYS[day]} ${value}`).join(', ')}`;

  return (
    <>
      <Style name="pleated-weeks">{css}</Style>
      <Chart
        {...props}
        className={classes('sp-pleated-weeks', className)}
        height={height}
        margin={{ left: 34, right: 4, top: 14, bottom: 30 }}
        table={{ columns: ['Week', ...DAYS], rows: weeks.map(({ name, days }) => [name, ...days.map((value) => formatNumber(value))]) }}
        before={() => (
          <div className="sp-pleated-weeks-head">
            <b>
              {formatNumber(total(week?.days ?? []))} {unit}
            </b>
            <span>{week?.name}. Pull the paper open.</span>
          </div>
        )}
        overlay={(plot) => (
          <div
            className="sp-pleated-weeks-grab"
            data-grab=""
            role="slider"
            tabIndex={0}
            aria-label="Open week"
            aria-valuemin={0}
            aria-valuemax={last}
            aria-valuenow={Math.round(at)}
            aria-valuetext={says}
            onPointerDown={(event: PointerEvent<HTMLElement>) => {
              event.currentTarget.setPointerCapture(event.pointerId);
              drag.current = { x: event.clientX, at, moved: false };
            }}
            onPointerMove={(event) => {
              const held = drag.current;
              if (!held) return;
              const dx = event.clientX - held.x;
              held.moved ||= Math.abs(dx) > 4;
              if (held.moved) go(held.at + dx / Math.max(12, fold(plot).thin + 2));
            }}
            onPointerUp={(event) => {
              const held = drag.current;
              drag.current = null;
              if (!held) return;
              if (held.moved) return setAt((old) => Math.round(old));
              // A press on a pleat opens that week.
              const { x } = spotOn(event.currentTarget, event);
              const found = fold(plot).starts.findIndex((start) => start > x);
              go(found < 0 ? last : found - 1);
            }}
            onPointerCancel={() => (drag.current = null)}
            onKeyDown={key}
          />
        )}
      >
        {(plot) => {
          const { open, starts } = fold(plot);
          const y = linear(domain, [plot.bottom - 8, plot.top + 8]);
          // The paper zigzags where it is folded. The numbers never move up or down.
          const zig = starts.map((_, edge) => (edge % 2 ? -5 : 5) * (1 - ((open[edge - 1] ?? 0) + (open[edge] ?? 0)) / 2));
          const points: Point[] = weeks.flatMap(({ days }, index) =>
            days.map((value, day): Point => [(starts[index] ?? 0) + ((day + 0.5) / 7) * ((starts[index + 1] ?? 0) - (starts[index] ?? 0)), y(value)]),
          );
          return (
            <>
              <AxisY plot={plot} base={y(0)} lines={false} ticks={y.ticks(4).map((value) => ({ at: y(value), label: formatNumber(value) }))} />
              {weeks.map(({ name }, index) => {
                const [from, to] = [starts[index] ?? 0, starts[index + 1] ?? 0];
                const face = `M${from} ${plot.top + (zig[index] ?? 0)}L${to} ${plot.top + (zig[index + 1] ?? 0)}L${to} ${plot.bottom + (zig[index + 1] ?? 0)}L${from} ${plot.bottom + (zig[index] ?? 0)}Z`;
                return (
                  <g key={name}>
                    <path className="sp-pleated-weeks-face" d={face} />
                    <path className="sp-pleated-weeks-shade" d={face} opacity={(index % 2 ? 0.16 : 0.03) * (1 - (open[index] ?? 0))} />
                  </g>
                );
              })}
              {y.ticks(4).map((value) => (
                <line key={value} className="sp-grid" x1={plot.left} x2={plot.right} y1={y(value)} y2={y(value)} />
              ))}
              {/* Edge on, a week is only a squiggle, so it is drawn lighter until it lies flat. */}
              {weeks.map(({ name }, index) => (
                <path
                  key={name}
                  className="sp-pleated-weeks-line"
                  d={line(points.slice(Math.max(0, index * 7 - 1), index * 7 + 7))}
                  style={{ strokeWidth: 1.1 + 1.4 * (open[index] ?? 0), opacity: 0.5 + 0.5 * (open[index] ?? 0) }}
                />
              ))}
              <g className="sp-axis" textAnchor="middle">
                {weeks.map(({ name }, index) =>
                  // Only where the open week and its day letters leave room.
                  index % 4 || Math.abs(index - shown) < 2.5 ? null : (
                    <text key={name} x={((starts[index] ?? 0) + (starts[index + 1] ?? 0)) / 2} y={plot.bottom + 22}>
                      {name.replace('Week ', '')}
                    </text>
                  ),
                )}
              </g>
              {weeks.map(({ name, days }, index) => {
                const share = open[index] ?? 0;
                if (share <= 0.5) return null;
                const best = days.indexOf(Math.max(...days));
                return (
                  <g key={name} opacity={Math.min(1, (share - 0.5) * 6)}>
                    {days.map((value, day) => {
                      const [px, py] = points[index * 7 + day] ?? [0, 0];
                      return (
                        <g key={day}>
                          <circle className="sp-pleated-weeks-dot" cx={px} cy={py} r={4} />
                          <g className="sp-axis" textAnchor="middle">
                            <text x={px} y={plot.bottom + 22}>
                              {DAYS[day]?.[0]}
                            </text>
                          </g>
                          {day === best && (
                            <text className="sp-pleated-weeks-value" textAnchor="middle" x={px} y={py - 10}>
                              {value}
                            </text>
                          )}
                        </g>
                      );
                    })}
                  </g>
                );
              })}
            </>
          );
        }}
      </Chart>
    </>
  );
}
