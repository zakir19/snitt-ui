'use client';

import { useId, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import { Chart, Key, type ChartProps, type Plot } from '../kit/chart.tsx';
import { linear } from '../kit/scale.ts';
import { line, type Point } from '../kit/shape.ts';
import { Style, classes } from '../kit/style.tsx';

// lint-ok: physical - a chart is always drawn left to right, so its margins are sides
const css = `
.sp-train-graph-head{display:flex;flex-wrap:wrap;justify-content:space-between;align-items:flex-end;gap:6px 16px;margin-bottom:10px;direction:initial}
.sp-train-graph-head b{display:block;font-size:34px;line-height:1.05;letter-spacing:-.03em}
.sp-train-graph-head span{font-size:13px;color:var(--sp-quiet)}
.sp-train-graph-rail{stroke:var(--sp-edge);stroke-width:1.5}
.sp-train-graph-run{fill:none;stroke:var(--sp-ink);stroke-width:1.25;stroke-linejoin:round}
.sp-train-graph-run[data-express]{stroke:var(--sp-tone);stroke-width:2}
.sp-train-graph-ahead{opacity:.14}
.sp-train-graph-past{opacity:.4}
.sp-train-graph-past[data-express]{opacity:.9}
.sp-train-graph-wagon{transition:translate 140ms var(--sp-out)}
.sp-train-graph-wagon rect{fill:var(--sp-ink);stroke:var(--sp-card);stroke-width:1}
.sp-train-graph-wagon circle{fill:var(--sp-ink)}
.sp-train-graph-wagon[data-express] :is(rect,circle){fill:var(--sp-tone)}
.sp-train-graph-now{stroke:var(--sp-ink);stroke-width:2}
.sp-train-graph .sp-train-graph-count{font-weight:700;paint-order:stroke;stroke:var(--sp-card);stroke-width:4px;stroke-linejoin:round}
.sp-train-graph-grab{position:absolute;width:36px;margin-inline-start:-18px;touch-action:none;cursor:ew-resize;border-radius:8px}
.sp-train-graph-pill{position:absolute;top:-4px;left:50%;translate:-50% 0;padding:2px 8px;border-radius:10px;background:var(--sp-ink);color:var(--sp-paper);font-size:12px;font-weight:700;white-space:nowrap;transition:scale var(--sp-press)}
.sp-train-graph-pill::after{content:'';position:absolute;top:100%;left:calc(50% - 4px);border:4px solid transparent;border-top-color:var(--sp-ink)}
.sp-train-graph-grab:active .sp-train-graph-pill{scale:1.15}
@media (prefers-reduced-motion:reduce){.sp-train-graph-wagon,.sp-train-graph-pill{transition:none}}
@media (forced-colors:active){.sp-train-graph-wagon rect{fill:CanvasText}.sp-train-graph-wagon[data-express] rect{fill:Highlight}.sp-train-graph-pill{border:1px solid}}
`;

export interface Run {
  name: string;
  /** Goes ahead of the queue. */
  express?: boolean;
  /** For every station it has reached: when it arrived and when it left, in minutes after midnight. */
  stops: readonly (readonly [arrived: number, left: number])[];
}

export interface TrainGraphProps extends Omit<ChartProps, 'table' | 'children' | 'explore' | 'overlay' | 'before' | 'margin'> {
  /** The stations in the order an order passes them. */
  stations: readonly string[];
  /** One line per order. */
  runs: readonly Run[];
  /** The first minute on the sheet. */
  from: number;
  /** The last minute on the sheet. */
  to: number;
  /** Where the now line stands at first. */
  at: number;
}

const time = (minutes: number): string => `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(Math.round(minutes) % 60).padStart(2, '0')}`;

/** Where an order is at a moment: waiting at a station, or on its way to the next. */
function locate({ stops }: Run, now: number): { station: number; waiting: boolean } | null {
  for (let index = 0; index < stops.length; index += 1) {
    const [arrived, left] = stops[index] as [number, number];
    if (now < arrived) {
      const before = stops[index - 1];
      return before ? { station: index - 1 + (now - before[1]) / (arrived - before[1] || 1), waiting: false } : null;
    }
    if (now < left) return { station: index, waiting: true };
  }
  return null;
}

/** A railway timetable for orders. Drag the now line and small wagons run along their lines, so queues and overtakes show. */
export function TrainGraph({ stations, runs, from, to, at, className, height = 270, ...props }: TrainGraphProps) {
  const [now, setNow] = useState(at);
  const drag = useRef<{ x: number; now: number; per: number } | null>(null);
  const id = useId();

  const places = runs.map((run) => ({ run, where: locate(run, now) }));
  const queues = stations.map((_, station) =>
    places.filter(({ where }) => where?.waiting && where.station === station).sort((a, b) => (a.run.stops[station]?.[1] ?? 0) - (b.run.stops[station]?.[1] ?? 0)),
  );
  const longest = queues.reduce((best, queue, index) => (queue.length > (queues[best]?.length ?? 0) ? index : best), 0);
  const count = queues[longest]?.length ?? 0;
  const moving = places.filter(({ where }) => where && !where.waiting).length;

  const go = (next: number): void => setNow(Math.round(Math.max(from, Math.min(to, next))));
  const key = (event: KeyboardEvent): void => {
    const next = { ArrowRight: now + 5, ArrowUp: now + 5, ArrowLeft: now - 5, ArrowDown: now - 5, PageUp: now + 60, PageDown: now - 60, Home: from, End: to }[event.key];
    if (next === undefined) return;
    event.preventDefault();
    go(next);
  };

  const place = (plot: Plot) => ({
    x: linear([from, to], [plot.left, plot.right]),
    y: linear([0, Math.max(1, stations.length - 1)], [plot.top, plot.bottom]),
  });
  const says = `${time(now)}: ${queues.map((queue, index) => `${queue.length} at ${stations[index]}`).join(', ')}, ${moving} on the way`;

  return (
    <>
      <Style name="train-graph">{css}</Style>
      <Chart
        {...props}
        className={classes('sp-train-graph', className)}
        height={height}
        margin={{ left: 56, right: 14, top: 36, bottom: 26 }}
        table={{
          columns: ['Order', ...stations],
          rows: runs.map(({ name, express, stops }) => [express ? `${name}, express` : name, ...stations.map((_, index) => (stops[index] ? time(stops[index][0]) : 'not yet'))]),
        }}
        before={() => (
          <div className="sp-train-graph-head">
            <div>
              <b>{count} waiting</b>
              <span>
                at {stations[longest]?.toLowerCase()}, the longest queue at {time(now)}
              </span>
            </div>
            <Key items={[{ name: 'Express', color: 'var(--sp-tone)' }, { name: 'Standard', color: 'var(--sp-ink)' }]} />
          </div>
        )}
        overlay={(plot) => (
          <div
            className="sp-train-graph-grab"
            data-grab=""
            role="slider"
            tabIndex={0}
            aria-label="Time shown"
            aria-valuemin={from}
            aria-valuemax={to}
            aria-valuenow={now}
            aria-valuetext={says}
            style={{ left: place(plot).x(now), top: 4, height: plot.bottom }}
            onKeyDown={key}
            onPointerDown={(event: PointerEvent<HTMLElement>) => {
              event.currentTarget.setPointerCapture(event.pointerId);
              drag.current = { x: event.clientX, now, per: (to - from) / (plot.right - plot.left) };
            }}
            onPointerMove={(event) => {
              const held = drag.current;
              if (held) go(held.now + (event.clientX - held.x) * held.per);
            }}
            onPointerUp={() => (drag.current = null)}
            onPointerCancel={() => (drag.current = null)}
          >
            <span className="sp-train-graph-pill">{time(now)}</span>
          </div>
        )}
      >
        {(plot) => {
          const { x, y } = place(plot);
          const path = ({ stops }: Run): string => line(stops.flatMap(([arrived, left], index): Point[] => [[x(arrived), y(index)], [x(Math.min(left, to)), y(index)]]));
          return (
            <>
              <clipPath id={`${id}past`}>
                <rect x={plot.left} y={0} width={Math.max(0, x(now) - plot.left)} height={plot.height} />
              </clipPath>
              <clipPath id={`${id}sheet`}>
                <rect x={plot.left} y={0} width={plot.right - plot.left} height={plot.height} />
              </clipPath>
              {stations.map((name, index) => (
                <g key={name} className="sp-axis">
                  <line className="sp-train-graph-rail" x1={plot.left} x2={plot.right} y1={y(index) + 7} y2={y(index) + 7} />
                  <text x={plot.left - 8} y={y(index)} textAnchor="end" dy=".32em">
                    {name}
                  </text>
                </g>
              ))}
              <g className="sp-axis" textAnchor="middle">
                {Array.from({ length: Math.floor((to - from) / 60) + 1 }, (_, index) => from + index * 60).map((minute, index) =>
                  index % (plot.width < 420 ? 2 : 1) ? null : (
                    <text key={minute} x={x(minute)} y={plot.bottom + 24}>
                      {time(minute)}
                    </text>
                  ),
                )}
              </g>
              <g clipPath={`url(#${id}sheet)`}>
                {runs.map((run) => (
                  <path key={run.name} className="sp-train-graph-run sp-train-graph-ahead" data-express={run.express || undefined} d={path(run)} />
                ))}
              </g>
              <g clipPath={`url(#${id}past)`}>
                {runs.map((run) => (
                  <path key={run.name} className="sp-train-graph-run sp-train-graph-past" data-express={run.express || undefined} d={path(run)} />
                ))}
              </g>
              <line className="sp-train-graph-now" x1={x(now)} x2={x(now)} y1={plot.top - 14} y2={plot.bottom + 8} />
              {places.map(({ run, where }) => {
                if (!where) return null;
                // Waiting wagons line up behind the now line, the next one to leave in front.
                const rank = where.waiting ? (queues[where.station]?.findIndex((other) => other.run === run) ?? 0) : 0;
                const px = where.waiting ? Math.max(plot.left + 5, x(now) - 7 - rank * 10) : x(now);
                return (
                  <g key={run.name} className="sp-train-graph-wagon" data-express={run.express || undefined} style={{ translate: `${px.toFixed(1)}px ${y(where.station).toFixed(1)}px` }}>
                    <rect x="-4.75" y="-8" width="9.5" height="13" rx="2" />
                    <circle cx="-2.5" cy="6.5" r="1.9" />
                    <circle cx="2.5" cy="6.5" r="1.9" />
                  </g>
                );
              })}
              {queues.map((queue, index) =>
                queue.length > 1 ? (
                  <text key={index} className="sp-train-graph-count" x={Math.min(plot.right - 8, x(now) + 8)} y={y(index) - 6} textAnchor={x(now) > plot.right - 20 ? 'end' : 'start'}>
                    {queue.length}
                  </text>
                ) : null,
              )}
            </>
          );
        }}
      </Chart>
    </>
  );
}
