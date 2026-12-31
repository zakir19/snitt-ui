'use client';

import { useState } from 'react';
import { AxisY, Chart, useTween, type ChartProps, type Plot } from '../kit/chart.tsx';
import { extent, formatNumber, linear, nice } from '../kit/scale.ts';
import { line, type Point } from '../kit/shape.ts';
import { Style, classes } from '../kit/style.tsx';

// lint-ok: physical - a chart is always drawn left to right, so its margins are sides
const css = `
.sp-moving-feasts-head{display:grid;gap:8px;margin-bottom:6px;direction:initial}
.sp-moving-feasts-pins{display:flex;flex-wrap:wrap;gap:6px}
.sp-moving-feasts-pin{display:inline-flex;align-items:center;gap:7px;min-height:38px;padding:0 14px;border-radius:10px;border:1.5px solid var(--sp-edge);font-size:14px;font-weight:600;transition:scale var(--sp-press),background-color 150ms,color 150ms}
.sp-moving-feasts-pin:active{scale:.95}
.sp-moving-feasts-pin[aria-pressed=true]{background:var(--sp-ink);border-color:var(--sp-ink);color:var(--sp-paper)}
.sp-moving-feasts-pin svg{transition:rotate var(--sp-pop);rotate:40deg}
.sp-moving-feasts-pin[aria-pressed=true] svg{rotate:0deg}
.sp-moving-feasts-head p{margin:0;font-size:13px;color:var(--sp-quiet);min-height:38px}
.sp-moving-feasts-key{display:flex;gap:16px;font-size:13px;color:var(--sp-quiet)}
.sp-moving-feasts-key span::before{content:'';display:inline-block;width:18px;margin-inline-end:6px;vertical-align:middle;border-top:3px solid var(--sp-1)}
.sp-moving-feasts-key span+span::before{border-top:2px solid var(--sp-ink)}
.sp-moving-feasts-now{fill:none;stroke:var(--sp-1);stroke-width:3;stroke-linejoin:round;stroke-linecap:round}
.sp-moving-feasts-then{fill:none;stroke:var(--sp-ink);stroke-width:1.5;stroke-linejoin:round}
.sp-moving-feasts-comb{stroke:var(--sp-ink);stroke-width:1.5}
.sp-moving-feasts-flag{stroke:var(--sp-1);stroke-width:1.5}
.sp-moving-feasts-old{stroke:var(--sp-ink);stroke-width:1.5;stroke-dasharray:3 3}
.sp-moving-feasts-head-now{fill:var(--sp-1)}
.sp-moving-feasts-head-old{fill:var(--sp-card);stroke:var(--sp-ink);stroke-width:1.5}
.sp-moving-feasts-gap{stroke:var(--sp-ink);stroke-width:1.5;fill:none}
.sp-moving-feasts .sp-moving-feasts-days{font-weight:700;paint-order:stroke;stroke:var(--sp-card);stroke-width:4px;stroke-linejoin:round}
@media (prefers-reduced-motion:reduce){.sp-moving-feasts-pin,.sp-moving-feasts-pin svg{transition:none}}
@media (forced-colors:active){.sp-moving-feasts-pin[aria-pressed=true]{background:Highlight;color:HighlightText}}
`;

export interface Feast {
  name: string;
  /** Which day of the drawn window it falls on this year and fell on last year, from 0. */
  now: number;
  then: number;
}

export interface MovingFeastsProps extends Omit<ChartProps, 'table' | 'children' | 'explore' | 'before' | 'margin'> {
  /** One value per day this year, over the drawn window. */
  now: readonly number[];
  /** The same calendar window last year. */
  then: readonly number[];
  /** The holidays that fall on other dates each year. */
  feasts: readonly Feast[];
  /** Names a day of the window, such as “5 Apr”. */
  day: (index: number) => string;
  /** What a value counts. */
  unit: string;
}

/** Two years whose holidays fall on different dates. Pin one and last year stretches and squeezes until both peaks stand on the same spot. */
export function MovingFeasts({ now, then, feasts, day, unit, className, height = 270, ...props }: MovingFeastsProps) {
  const [pinned, setPinned] = useState<readonly string[]>([]);
  const end = Math.max(1, now.length - 1);
  const goals = feasts.map((feast) => (pinned.includes(feast.name) ? feast.now : feast.then));
  const moved = useTween(goals);
  const domain = nice([0, extent([...now, ...then])[1]], { count: 4, zero: true });

  // Between two pinned dates last year's days are spread evenly, so only the calendar bends, never a number.
  const knots = [[0, 0], ...feasts.map((feast, index) => [feast.then, moved[index] ?? feast.then] as const), [end, end]].sort((a, b) => (a[0] ?? 0) - (b[0] ?? 0));
  const bend = (date: number): number => {
    const next = knots.findIndex(([from = 0]) => from >= date);
    const [a = 0, b = 0] = knots[Math.max(0, next - 1)] ?? [];
    const [c = end, d = end] = knots[Math.max(0, next)] ?? [];
    return c === a ? d : b + ((date - a) / (c - a)) * (d - b);
  };
  const last = feasts.findLast((feast) => pinned.includes(feast.name));
  const says = last
    ? `${last.name}: ${formatNumber(now[last.now] ?? 0)} ${unit} this year, ${formatNumber(then[last.then] ?? 0)} last year.`
    : `${feasts.map((feast) => `${feast.name} moved ${Math.abs(feast.then - feast.now)} days`).join('. ')}. Pin one to line up its peaks.`;

  const scales = (plot: Plot) => ({ x: linear([0, end], [plot.left, plot.right]), y: linear(domain, [plot.bottom, plot.top]) });

  return (
    <>
      <Style name="moving-feasts">{css}</Style>
      <Chart
        {...props}
        className={classes('sp-moving-feasts', className)}
        height={height}
        margin={{ left: 36, right: 10, top: 34, bottom: 42 }}
        table={{ columns: ['Day', `${unit} this year`, `${unit} last year`], rows: now.map((value, index) => [day(index), value, then[index] ?? '']) }}
        before={() => (
          <div className="sp-moving-feasts-head">
            <div className="sp-moving-feasts-pins">
              {feasts.map(({ name }) => (
                <button
                  key={name}
                  type="button"
                  className="sp-moving-feasts-pin"
                  aria-pressed={pinned.includes(name)}
                  onClick={() => setPinned((old) => (old.includes(name) ? old.filter((other) => other !== name) : [...old, name]))}
                >
                  <svg width="12" height="16" viewBox="0 0 12 16" fill="currentColor" aria-hidden="true">
                    <path d="M2 0h8v2H9l.5 5L12 9v1.500H7V15l-1 1-1-1v-4.500H0V9l2.500-2L3 2H2Z" />
                  </svg>
                  Pin {name}
                </button>
              ))}
            </div>
            <p aria-live="polite">{says}</p>
            <div className="sp-moving-feasts-key">
              <span>This year</span>
              <span>Last year</span>
            </div>
          </div>
        )}
        explore={(plot) => {
          const { x, y } = scales(plot);
          return {
            count: now.length,
            at: (index) => [x(index), y(now[index] ?? 0)],
            text: (index) => `${day(index)}: ${now[index]} ${unit} this year, ${then[index]} on the same date last year`,
            tip: (index) => (
              <>
                <b>{`${formatNumber(now[index] ?? 0)} ${unit}`}</b>
                {day(index)}. Last year {formatNumber(then[index] ?? 0)}
              </>
            ),
          };
        }}
      >
        {(plot) => {
          const { x, y } = scales(plot);
          return (
            <>
              <AxisY plot={plot} base={y(0)} ticks={y.ticks(4).map((value) => ({ at: y(value), label: formatNumber(value) }))} />
              <path className="sp-moving-feasts-then" d={line(then.map((value, index): Point => [x(bend(index)), y(value)]))} />
              <path className="sp-moving-feasts-now" d={line(now.map((value, index): Point => [x(index), y(value)]))} />
              {/* Last year's weeks, one tooth each: where they crowd, its calendar is squeezed. */}
              {Array.from({ length: Math.floor(end / 7) + 1 }, (_, week) => (
                <line key={week} className="sp-moving-feasts-comb" x1={x(bend(week * 7))} x2={x(bend(week * 7))} y1={plot.bottom + 3} y2={plot.bottom + 12} />
              ))}
              <g className="sp-axis" textAnchor="middle">
                {[0, 1, 2, 3].map((part) => {
                  const index = Math.round((end * (part + 0.5)) / 4);
                  return (
                    <text key={part} x={x(index)} y={plot.bottom + 28}>
                      {day(index)}
                    </text>
                  );
                })}
              </g>
              {feasts.map((feast, index) => {
                const here = x(feast.now);
                const there = x(bend(feast.then));
                const apart = Math.abs(there - here);
                return (
                  <g key={feast.name}>
                    <line className="sp-moving-feasts-flag" x1={here} x2={here} y1={plot.top - 10} y2={plot.bottom} />
                    <line className="sp-moving-feasts-old" x1={there} x2={there} y1={plot.top - 10} y2={plot.bottom} />
                    <circle className="sp-moving-feasts-head-old" cx={there} cy={plot.top - 10} r={6} />
                    <circle className="sp-moving-feasts-head-now" cx={here} cy={plot.top - 10} r={apart < 2 ? 3 : 6} />
                    {apart > 8 && <path className="sp-moving-feasts-gap" d={`M${here} ${plot.top - 22}v-5H${there}v5`} />}
                    <text className="sp-moving-feasts-days" x={(here + there) / 2} y={plot.top - (apart > 8 ? 31 : 22)} textAnchor="middle">
                      {apart < 2 ? feast.name : `${Math.round(Math.abs((moved[index] ?? feast.then) - feast.now))} days`}
                    </text>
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
