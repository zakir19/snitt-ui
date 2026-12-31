'use client';

import { useState, type CSSProperties } from 'react';
import { Chart, type ChartProps, type Plot } from '../kit/chart.tsx';
import { extent, formatNumber, linear } from '../kit/scale.ts';
import { line, type Point } from '../kit/shape.ts';
import { Style, classes } from '../kit/style.tsx';

// lint-ok: physical - a trail is always walked left to right on a chart
const css = `
.sp-ascent-tally{--up:var(--sp-1);--down:var(--sp-8)}
.sp-ascent-tally-board{display:grid;grid-template-columns:auto 1fr auto;align-items:center;gap:6px 10px;margin-bottom:4px;font-size:13px;color:var(--sp-quiet);direction:initial}
.sp-ascent-tally-board b{color:var(--sp-ink);font-size:20px;font-weight:750;letter-spacing:-.02em;text-align:end;min-width:4.2em}
.sp-ascent-tally-blocks{display:flex;gap:2px;height:18px;direction:ltr;border-radius:4px;background:var(--sp-soft);overflow:clip}
.sp-ascent-tally-blocks i{height:100%;background:var(--c);border-radius:2px;flex:none;animation:sp-ascent-tally-drop var(--sp-pop) both}
.sp-ascent-tally-net{grid-column:1/-1;min-height:2.9em;line-height:1.45;text-wrap:balance}
@keyframes sp-ascent-tally-drop{from{translate:0 -18px}}
.sp-ascent-tally-ahead{fill:none;stroke:var(--sp-edge);stroke-width:2;stroke-dasharray:2 5;stroke-linecap:round}
.sp-ascent-tally-land{fill:var(--sp-soft);opacity:.6}
.sp-ascent-tally-walked{fill:none;stroke-width:5;stroke-linecap:round;stroke-linejoin:round}
.sp-ascent-tally-walker{fill:none;stroke:var(--sp-ink);stroke-width:3;stroke-linecap:round;stroke-linejoin:round}
.sp-ascent-tally-range{position:absolute;top:0;height:100%;appearance:none;background:none;cursor:ew-resize;touch-action:pan-y;border-radius:8px}
.sp-ascent-tally-range::-webkit-slider-thumb{appearance:none;width:1px;height:1px}
.sp-ascent-tally-range::-moz-range-thumb{width:1px;height:1px;border:0;opacity:0}
@media (prefers-reduced-motion:reduce){.sp-ascent-tally-blocks i{animation:none}}
@media (forced-colors:active){.sp-ascent-tally-blocks i{forced-color-adjust:none}.sp-ascent-tally-walker{stroke:CanvasText}}
`;

export interface AscentTallyProps extends Omit<ChartProps, 'table' | 'children' | 'explore' | 'before' | 'overlay' | 'margin'> {
  /** Heights along the way, one for every stretch of the same length. */
  heights: readonly number[];
  /** Length of one stretch in kilometres. */
  stretch?: number;
  /** Where the walker stands at first, counted in stretches. */
  start?: number;
}

/** A trail you walk by dragging. Every climb drops a block on one counter and every fall on another, so a flat result still shows all the metres. */
export function AscentTally({ heights, stretch = 0.5, start = 3, className, height = 224, ...props }: AscentTallyProps) {
  const last = heights.length - 1;
  const [{ at, back }, setWalk] = useState({ at: Math.min(start, last), back: false });
  const heightAt = (place: number): number => {
    const i = Math.min(last - 1, Math.floor(place));
    return (heights[i] ?? 0) + ((heights[i + 1] ?? 0) - (heights[i] ?? 0)) * (place - i);
  };
  // Every stretch walked so far, as the metres it went up or down.
  const steps = heights.slice(1).flatMap((value, i) => (at > i ? [{ i, rise: heightAt(Math.min(at, i + 1)) - (heights[i] ?? value) }] : []));
  const sum = (sign: 1 | -1): number => steps.reduce((total, { rise }) => total + Math.max(0, rise * sign), 0);
  const whole = heights.slice(1).reduce<[number, number]>(([up, down], value, i) => {
    const rise = value - (heights[i] ?? value);
    return [up + Math.max(0, rise), down + Math.max(0, -rise)];
  }, [0, 0]);
  const most = Math.max(1, ...whole);
  const [up, down] = [Math.round(sum(1)), Math.round(sum(-1))];
  const net = Math.round(heightAt(at) - (heights[0] ?? 0));
  const [low, high] = extent(heights);
  const km = formatNumber(at * stretch, { maximumFractionDigits: 1 });
  const said = `${km} km: ${formatNumber(up)} m climbed, ${formatNumber(down)} m descended, ${net === 0 ? 'level with the start' : `${formatNumber(Math.abs(net))} m ${net > 0 ? 'above' : 'below'} the start`}`;

  const scales = (plot: Plot) => ({ x: linear([0, last], [plot.left, plot.right]), y: linear([low - 40, high], [plot.bottom, plot.top]) });
  // The lean and the legs come from where the walker is, so dragging slowly walks slowly.
  const slope = (heights[Math.min(last, Math.floor(at) + 1)] ?? 0) - (heights[Math.min(last - 1, Math.floor(at))] ?? 0);
  const lean = Math.max(-16, Math.min(16, (slope / 6) * (back ? -1 : 1)));
  // One leg: thigh from the hip, shin bent only while the foot swings forward.
  const leg = (phase: number): string => {
    const thigh = Math.sin(phase) * 0.55;
    const shin = thigh - Math.max(0, Math.cos(phase)) * 0.9;
    const knee: Point = [Math.sin(thigh) * 7, -13 + Math.cos(thigh) * 7];
    return `M0 -13L${knee[0]} ${knee[1]}L${knee[0] + Math.sin(shin) * 7} ${knee[1] + Math.cos(shin) * 7}`;
  };

  return (
    <>
      <Style name="ascent-tally">{css}</Style>
      <Chart
        {...props}
        className={classes('sp-ascent-tally', className)}
        height={height}
        margin={{ top: 52, left: 14, right: 14, bottom: 22 }}
        table={{ columns: ['Kilometre', 'Height, m', 'Change, m'], rows: heights.map((value, i) => [formatNumber(i * stretch), formatNumber(value), formatNumber(value - (heights[i - 1] ?? value))]) }}
        before={() => (
          <div className="sp-ascent-tally-board">
            {([['↑ Up', 1, up, 'var(--up)'], ['↓ Down', -1, down, 'var(--down)']] as const).map(([name, sign, total, color]) => (
              <div key={name} style={{ display: 'contents' }}>
                <span>{name}</span>
                <span className="sp-ascent-tally-blocks" aria-hidden="true">
                  {steps.map(({ i, rise }) => (rise * sign > 0 ? <i key={i} style={{ '--c': color, background: color, width: `calc(${((rise * sign) / most) * 100}% - 2px)` } as CSSProperties} /> : null))}
                </span>
                <b>{`${formatNumber(total)} m`}</b>
              </div>
            ))}
            <p className="sp-ascent-tally-net">
              {net === 0 ? 'Level with the start' : `${formatNumber(Math.abs(net))} m ${net > 0 ? 'higher' : 'lower'} than the start`}
              {`, after ${formatNumber(up + down)} m of climbing and descending in ${km} km.`}
            </p>
          </div>
        )}
        overlay={(plot) => (
          <input
            type="range"
            className="sp-ascent-tally-range"
            data-grab=""
            aria-label="Walk the trail"
            aria-valuetext={said}
            min={0}
            max={last}
            step={0.25}
            value={at}
            style={{ left: plot.left, width: plot.right - plot.left }}
            onChange={(event) => {
              const next = Number(event.target.value);
              setWalk((walk) => ({ at: next, back: next === walk.at ? walk.back : next < walk.at }));
            }}
          />
        )}
      >
        {(plot) => {
          const { x, y } = scales(plot);
          const points: Point[] = heights.map((value, i) => [x(i), y(value)]);
          const here: Point = [x(at), y(heightAt(at))];
          return (
            <>
              <path className="sp-ascent-tally-land" d={`${line(points)}V${plot.bottom}H${plot.left}Z`} />
              <line className="sp-base" x1={plot.left} x2={plot.right} y1={y(heights[0] ?? 0)} y2={y(heights[0] ?? 0)} strokeDasharray="4 4" />
              <path className="sp-ascent-tally-ahead" d={line(points)} />
              {steps.map(({ i, rise }) => (
                <path key={i} className="sp-ascent-tally-walked" style={{ stroke: rise >= 0 ? 'var(--up)' : 'var(--down)' }} d={line([points[i] as Point, at < i + 1 ? here : (points[i + 1] as Point)])} />
              ))}
              <g className="sp-axis">
                <text x={plot.left} y={plot.bottom + 18}>{`Start ${formatNumber(heights[0] ?? 0)} m`}</text>
                <text x={plot.right} y={plot.bottom + 18} textAnchor="end">{`${formatNumber(last * stretch)} km`}</text>
              </g>
              <g className="sp-ascent-tally-walker" transform={`translate(${here[0]} ${here[1] - 3}) scale(${back ? -1.35 : 1.35} 1.35)`}>
                <path d={`${leg(at * 5)}${leg(at * 5 + Math.PI)}`} />
                <g transform={`rotate(${lean} 0 -13)`}>
                  <path d="M0 -13L1 -25M1 -22L9 -16M9 -18L11 0" />
                  <path d="M-3 -24q-6 1-5 8l5 1Z" fill="var(--sp-ink)" />
                  <circle cx="2" cy="-31" r="4.5" fill="var(--sp-ink)" stroke="none" />
                </g>
              </g>
            </>
          );
        }}
      </Chart>
    </>
  );
}
