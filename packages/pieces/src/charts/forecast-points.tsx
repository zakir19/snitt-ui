'use client';

import { useId, useRef, useState } from 'react';
import { AxisX, AxisY, Chart, type ChartProps, type Plot } from '../kit/chart.tsx';
import { useFrame } from '../kit/live.ts';
import { extent, formatNumber, linear, nice } from '../kit/scale.ts';
import { line, type Point } from '../kit/shape.ts';
import { Style, classes } from '../kit/style.tsx';

// lint-ok: physical - a railway on a chart runs left to right
const css = `
.sp-forecast-points-frame{display:flex;justify-content:space-between;align-items:flex-end;gap:12px;margin-bottom:6px;direction:initial}
.sp-forecast-points-out{font-size:13px;line-height:1.4;color:var(--sp-quiet)}
.sp-forecast-points-out b{display:block;font-size:26px;line-height:1.2;font-weight:750;letter-spacing:-.02em;color:var(--sp-ink)}
.sp-forecast-points-levers{display:flex;border:0;padding:0;margin:0;min-width:0;border-bottom:8px solid var(--sp-ink);border-radius:0 0 6px 6px}
.sp-forecast-points-lever{position:relative;display:grid;justify-items:center;align-content:end;gap:2px;width:54px;min-height:74px;font-size:12px;color:var(--sp-quiet)}
.sp-forecast-points-lever input{position:absolute;inset:0;width:100%;height:100%;appearance:none;border-radius:8px;cursor:pointer}
.sp-forecast-points-arm{position:relative;width:6px;height:44px;border-radius:3px;background:var(--sp-edge);transform-origin:50% 100%;rotate:-14deg;transition:rotate var(--sp-loose),background-color 120ms}
.sp-forecast-points-arm::before{content:'';position:absolute;top:-4px;left:-4px;width:14px;height:16px;border-radius:7px;background:inherit}
.sp-forecast-points-lever input:active~.sp-forecast-points-arm{rotate:-6deg}
.sp-forecast-points-lever input:checked~.sp-forecast-points-arm{rotate:15deg;background:var(--sp-tone)}
.sp-forecast-points-lever input:checked~span:last-child{color:var(--sp-ink);font-weight:700}
.sp-forecast-points-sleepers{fill:none;stroke:var(--sp-edge);stroke-width:11;stroke-dasharray:1.5 6}
.sp-forecast-points-bed{fill:none;stroke:var(--sp-card);stroke-width:4;stroke-linejoin:round}
.sp-forecast-points-rails{stroke-linejoin:round;fill:none;stroke:var(--sp-edge);stroke-width:7}
.sp-forecast-points-live .sp-forecast-points-rails{stroke:var(--sp-ink)}
.sp-forecast-points-live .sp-forecast-points-sleepers{stroke:var(--sp-ink)}
.sp-forecast-points-blade{stroke:var(--sp-tone);stroke-width:5;stroke-linecap:round;transition:rotate var(--sp-loose)}
.sp-forecast-points-body{fill:var(--sp-tone);stroke:var(--sp-card);stroke-width:1.5;stroke-linejoin:round}
.sp-forecast-points-wheel{fill:var(--sp-ink);stroke:var(--sp-card);stroke-width:1.5}
.sp-forecast-points-hub{fill:var(--sp-card)}
.sp-forecast-points .sp-forecast-points-end{paint-order:stroke;stroke:var(--sp-card);stroke-width:4px;stroke-linejoin:round}
@media (prefers-reduced-motion:reduce){.sp-forecast-points-arm,.sp-forecast-points-blade{transition:none}}
@media (forced-colors:active){.sp-forecast-points-arm{forced-color-adjust:none;background:CanvasText}.sp-forecast-points-rails,.sp-forecast-points-sleepers{stroke:GrayText}.sp-forecast-points-live path:not(.sp-forecast-points-bed){stroke:CanvasText}}
`;

export interface ForecastPointsProps extends Omit<ChartProps, 'table' | 'children' | 'explore' | 'before' | 'margin'> {
  /** What has happened, oldest first. */
  history: readonly { name: string; value: number }[];
  /** Names of the steps still to come. */
  ahead: readonly string[];
  /** Up to four ways it could go, each with a value for every step ahead. */
  scenarios: readonly { name: string; values: readonly number[] }[];
  /** What a value counts. */
  unit: string;
}

/** A forecast as a railway. History is the line up to a junction, and throwing a lever switches the points so a wagon runs the chosen scenario. */
export function ForecastPoints({ history, ahead, scenarios, unit, className, height = 250, ...props }: ForecastPointsProps) {
  const id = useId();
  const [picked, setPicked] = useState(Math.floor(scenarios.length / 2));
  // The points are set for `set`. The wagon has to be back behind them before they may move.
  const [set, setSet] = useState(picked);
  const junction = history.length - 1;
  const end = junction + ahead.length;
  // The wagon stops a little short of the last month, clear of the name of its line.
  const buffer = end - 0.35;
  const [along, setAlong] = useState(buffer);
  const train = useRef({ at: buffer, speed: 0 });
  const stage = useRef<HTMLDivElement>(null);
  const wake = useFrame(stage, ({ delta, still }) => {
    const state = train.current;
    const goal = set === picked ? buffer : junction - 0.55;
    if (still) {
      if (set !== picked) setSet(picked);
      Object.assign(state, { at: buffer, speed: 0 });
      setAlong(buffer);
      return false;
    }
    // A heavy thing gets going slowly, holds a top speed and brakes before the buffer.
    const want = Math.max(-9, Math.min(5, (goal - state.at) * 4));
    state.speed += (want - state.speed) * Math.min(1, delta * 9);
    state.at += state.speed * delta;
    const arrived = Math.abs(goal - state.at) < 0.04;
    if (arrived) Object.assign(state, { at: goal, speed: 0 });
    setAlong(state.at);
    if (arrived && set !== picked) {
      setSet(picked);
      return true;
    }
    return !arrived;
  });

  const all = [...history.map(({ value }) => value), ...scenarios.flatMap(({ values }) => values)];
  const domain = nice(extent(all), { count: 3 });
  const chosen = scenarios[picked];
  const final = chosen?.values.at(-1) ?? 0;
  const last = ahead.at(-1) ?? '';
  const names = [...history.map(({ name }) => name), ...ahead];
  const scales = (plot: Plot) => ({ x: linear([0, Math.max(1, end)], [plot.left + 4, plot.right - 8]), y: linear(domain, [plot.bottom - 6, plot.top + 6]) });
  const route = (plot: Plot, which: number): Point[] => {
    const { x, y } = scales(plot);
    return [history[junction]?.value ?? 0, ...(scenarios[which]?.values ?? [])].map((value, index) => [x(junction + index), y(value)]);
  };
  const past = (plot: Plot): Point[] => {
    const { x, y } = scales(plot);
    return history.map(({ value }, index) => [x(index), y(value)]);
  };
  const track = (d: string, key: string | number, live: boolean) => (
    <g key={key} className={live ? 'sp-forecast-points-live' : undefined}>
      <path className="sp-forecast-points-rails" d={d} />
      <path className="sp-forecast-points-bed" d={d} />
      <path className="sp-forecast-points-sleepers" d={d} />
    </g>
  );

  return (
    <>
      <Style name="forecast-points">{css}</Style>
      <Chart
        {...props}
        className={classes('sp-forecast-points', className)}
        height={height}
        margin={{ left: 40, right: 50, top: 34, bottom: 24 }}
        table={{ columns: ['Month', ...scenarios.map(({ name }) => name)], rows: names.map((name, index) => [name, ...scenarios.map(({ values }) => formatNumber((index <= junction ? history[index]?.value : values[index - junction - 1]) ?? 0))]) }}
        before={() => (
          <div className="sp-forecast-points-frame" ref={stage}>
            <p className="sp-forecast-points-out" role="status">
              <b>{formatNumber(final)}</b>
              {`${unit} in ${last}, ${chosen?.name.toLowerCase()} case`}
            </p>
            <fieldset className="sp-forecast-points-levers">
              <legend className="sp-sr">Scenario</legend>
              {scenarios.map(({ name }, index) => (
                <label key={name} className="sp-forecast-points-lever">
                  <input
                    type="radio"
                    name={id}
                    checked={index === picked}
                    onChange={() => {
                      setPicked(index);
                      wake();
                    }}
                  />
                  <span className="sp-forecast-points-arm" />
                  <span>{name}</span>
                </label>
              ))}
            </fieldset>
          </div>
        )}
      >
        {(plot) => {
          const { x, y } = scales(plot);
          const main = [...past(plot), ...route(plot, set).slice(1)];
          const place = (at: number): Point => {
            const i = Math.max(0, Math.min(main.length - 2, Math.floor(at)));
            const [ax, ay] = main[i] ?? [0, 0];
            const [bx, by] = main[i + 1] ?? [0, 0];
            return [ax + (bx - ax) * (at - i), ay + (by - ay) * (at - i)];
          };
          const [wx, wy] = place(along);
          const [fx, fy] = place(Math.min(end, along + 0.2));
          const [bx, by] = place(Math.max(0, along - 0.2));
          const tilt = (Math.atan2(fy - by, fx - bx) * 180) / Math.PI;
          const [jx, jy] = route(plot, set)[0] ?? [0, 0];
          const [nx, ny] = route(plot, picked)[1] ?? [1, 0];
          const blade = (Math.atan2(ny - jy, nx - jx) * 180) / Math.PI;
          return (
            <>
              <AxisY plot={plot} ticks={y.ticks(3).map((value) => ({ at: y(value), label: formatNumber(value) }))} />
              <AxisX plot={plot} ticks={names.map((name, index) => ({ at: x(index), label: name }))} />
              <line className="sp-base" x1={jx} x2={jx} y1={plot.top - 8} y2={plot.bottom} strokeDasharray="3 4" />
              <g className="sp-axis">
                <text x={jx - 6} y={plot.top - 10} textAnchor="end">Happened</text>
                <text x={jx + 6} y={plot.top - 10}>Forecast</text>
              </g>
              {scenarios.map((_, index) => (index === set ? null : track(line(route(plot, index)), index, false)))}
              {track(line(main), 'main', true)}
              <line className="sp-forecast-points-blade" x1={jx} y1={jy} x2={jx + 24} y2={jy} style={{ transformOrigin: `${jx}px ${jy}px`, rotate: `${blade.toFixed(2)}deg` }} />
              {scenarios.map(({ name, values }, index) => (
                <text key={name} className="sp-forecast-points-end" x={x(end) + 16} y={y(values.at(-1) ?? 0) + 4} style={{ fontWeight: index === picked ? 700 : 400, fill: index === picked ? undefined : 'var(--sp-quiet)' }}>
                  {name}
                </text>
              ))}
              {/* A goods wagon: two crates in an open truck on spoked wheels, standing on the rails. */}
              <g transform={`translate(${wx.toFixed(2)} ${wy.toFixed(2)}) rotate(${tilt.toFixed(2)}) scale(1.3)`}>
                <path className="sp-forecast-points-body" d="M-11 -29h10v10h-10zM1 -26h9v7h-9z" />
                <path className="sp-forecast-points-body" d="M-17 -20H17V-16H15L13 -9H-13L-15 -16H-17Z" />
                {[-8, 8].map((cx) => (
                  <g key={cx}>
                    <circle className="sp-forecast-points-wheel" cx={cx} cy="-6" r="5.5" />
                    <circle className="sp-forecast-points-hub" cx={cx} cy="-6" r="1.6" />
                  </g>
                ))}
              </g>
            </>
          );
        }}
      </Chart>
    </>
  );
}
