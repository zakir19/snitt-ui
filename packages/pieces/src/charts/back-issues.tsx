'use client';

import { useState } from 'react';
import { AxisY, Chart, useTween, type ChartProps, type Plot } from '../kit/chart.tsx';
import { formatNumber, linear, nice } from '../kit/scale.ts';
import { line, type Point } from '../kit/shape.ts';
import { vars } from '../kit/split.tsx';
import { Style, classes } from '../kit/style.tsx';

const css = `
.sp-back-issues{margin-block-end:58px}
.sp-back-issues-mast{border-block:3px double var(--sp-ink);padding:7px 0 6px;margin-bottom:8px;text-align:center}
.sp-back-issues-date{font-family:ui-serif,Georgia,'Times New Roman',serif;font-size:24px;font-weight:700;line-height:1.2;animation:sp-back-issues-turn var(--sp-settle)}
@keyframes sp-back-issues-turn{from{translate:0 -10px;opacity:0}}
.sp-back-issues-say{font-size:13px;line-height:1.4;color:var(--sp-quiet);min-height:2.8em;text-wrap:balance}
.sp-back-issues-fact,.sp-back-issues-guess{fill:none;stroke:var(--sp-ink);stroke-width:2.5;stroke-linejoin:round;stroke-linecap:round}
.sp-back-issues-guess{stroke:var(--sp-1);stroke-dasharray:5 5}
.sp-back-issues-dot{fill:var(--sp-ink)}
.sp-back-issues-ghost{animation:sp-back-issues-rise 800ms var(--sp-out) calc(var(--i)*40ms) backwards}
.sp-back-issues-ghost circle{fill:var(--sp-card);stroke:var(--sp-edge);stroke-width:1.5}
.sp-back-issues-wake{stroke:var(--sp-edge);stroke-width:1;stroke-dasharray:1 3;animation:sp-back-issues-wake 500ms calc(var(--i)*40ms + 300ms) backwards}
.sp-back-issues-later{fill:none;stroke:var(--sp-edge);stroke-width:1;opacity:.6}
.sp-back-issues-now{stroke:var(--sp-ink);stroke-width:1;stroke-dasharray:2 3}
.sp-back-issues-rack{display:block;width:100%;height:36px;margin:0;appearance:none;background:none;cursor:grab;direction:ltr;--track:linear-gradient(var(--sp-ink),var(--sp-ink)) center/100% 2px no-repeat,repeating-linear-gradient(90deg,var(--sp-ink) 0 2px,transparent 2px calc((100% - 2px)/var(--gaps))) center/calc(100% - 18px) 12px no-repeat}
.sp-back-issues-rack::-webkit-slider-runnable-track{height:36px;background:var(--track)}
.sp-back-issues-rack::-moz-range-track{height:36px;background:var(--track)}
.sp-back-issues-rack::-webkit-slider-thumb{appearance:none;width:20px;height:26px;margin-top:5px;border:2px solid var(--sp-ink);border-radius:3px;background:linear-gradient(var(--sp-ink),var(--sp-ink)) 50% 6px/10px 2px no-repeat,linear-gradient(var(--sp-ink),var(--sp-ink)) 50% 11px/10px 2px no-repeat,linear-gradient(var(--sp-ink),var(--sp-ink)) 50% 16px/10px 2px no-repeat var(--sp-card);transition:scale var(--sp-press)}
.sp-back-issues-rack::-moz-range-thumb{width:16px;height:22px;border:2px solid var(--sp-ink);border-radius:3px;background:var(--sp-card)}
.sp-back-issues-rack:active{cursor:grabbing}
.sp-back-issues-rack:active::-webkit-slider-thumb{scale:1.15}
.sp-back-issues-ends{display:flex;justify-content:space-between;font-size:12px;color:var(--sp-quiet);direction:ltr}
@keyframes sp-back-issues-rise{from{translate:0 var(--from);opacity:0}30%{opacity:1}}
@keyframes sp-back-issues-wake{from{opacity:0}}
@media (forced-colors:active){.sp-back-issues-rack{appearance:auto}}
@media (prefers-reduced-motion:reduce){.sp-back-issues-rack::-webkit-slider-thumb{transition:none}.sp-back-issues-date,.sp-back-issues-ghost,.sp-back-issues-wake{animation:none}}
`;

export interface BackIssuesProps extends Omit<ChartProps, 'table' | 'children' | 'explore' | 'before' | 'margin'> {
  /**
   * What was published, oldest first: the figures known on that day (`known`) and
   * the forecast for the steps after them. The last issue is taken as the truth.
   */
  data: readonly { date: string; known: readonly number[]; forecast: readonly number[] }[];
  /** Names of the steps. */
  steps: readonly string[];
  /** What a value counts. */
  unit: string;
}

/** Turn back the date and the chart shows what was believed that day. What was corrected later rises off it as faint ghosts. */
export function BackIssues({ data, steps, unit, label, height = 230, className, ...props }: BackIssuesProps) {
  const latest = data.length - 1;
  const [issue, setIssue] = useState(latest);
  const all = data.map(({ known, forecast }) => [...known, ...forecast]);
  const truth = all[latest] ?? [];
  const believed = all[issue] ?? [];
  const known = data[issue]?.known.length ?? 0;
  const domain = nice([0, Math.max(1, ...all.flat())], { count: 4, zero: true });
  const place = (plot: Plot) => ({ x: linear([0, steps.length - 1], [plot.left + 6, plot.right - 6]), y: linear(domain, [plot.bottom, plot.top]) });
  const final = truth.at(-1) ?? 0;
  const off = (believed.at(-1) ?? 0) - final;

  return (
    <>
      <Style name="back-issues">{css}</Style>
      <Chart
        {...props}
        label={label}
        className={classes('sp-back-issues', className)}
        height={height}
        margin={{ left: 34, right: 6, top: 10, bottom: 24 }}
        table={{ columns: ['Month', ...data.map(({ date }) => `Believed ${date}, ${unit}`)], rows: steps.map((step, i) => [step, ...all.map((values) => formatNumber(values[i] ?? 0))]) }}
        before={() => (
          <div role="status">
            <div className="sp-back-issues-mast">
              <p key={issue} className="sp-back-issues-date">{data[issue]?.date}</p>
            </div>
            <p className="sp-back-issues-say">
              {issue === latest
                ? `As we know it now. Turn back to see what we expected.`
                : `We expected ${formatNumber(believed.at(-1) ?? 0)} ${unit} in ${steps.at(-1)}. That was ${formatNumber(Math.abs(off))} too ${off > 0 ? 'many' : 'few'}.`}
            </p>
          </div>
        )}
        overlay={(plot) => (
          <div style={{ position: 'absolute', top: plot.height, insetInline: 0 }}>
            <input
              type="range"
              className="sp-back-issues-rack"
              style={vars({ '--gaps': Math.max(1, latest) })}
              min={0}
              max={latest}
              value={issue}
              data-grab=""
              aria-label="Date of the issue"
              aria-valuetext={data[issue]?.date}
              onChange={(event) => setIssue(Number(event.target.value))}
            />
            <div className="sp-back-issues-ends" aria-hidden="true">
              <span>{data[0]?.date}</span>
              <span>{data[latest]?.date}</span>
            </div>
          </div>
        )}
        explore={(plot) => {
          const { x, y } = place(plot);
          return {
            count: steps.length,
            at: (i) => [x(i), y(believed[i] ?? 0)],
            text: (i) => `${steps[i]}: ${i < known ? 'reported' : 'forecast'} ${formatNumber(believed[i] ?? 0)} ${unit}${issue < latest ? `, in the end ${formatNumber(truth[i] ?? 0)}` : ''}`,
          };
        }}
      >
        {(plot) => <Page plot={plot} believed={believed} truth={truth} known={known} issue={issue} old={issue < latest} steps={steps} place={place(plot)} />}
      </Chart>
    </>
  );
}

interface PageProps {
  plot: Plot;
  believed: readonly number[];
  truth: readonly number[];
  known: number;
  issue: number;
  old: boolean;
  steps: readonly string[];
  place: { x: (i: number) => number; y: ReturnType<typeof linear> };
}

function Page({ plot, believed, truth, known, issue, old, steps, place: { x, y } }: PageProps) {
  const values = useTween(believed, { bounce: 0, duration: 420 });
  const [cut = known - 1] = useTween([known - 1], { bounce: 0, duration: 420 });
  const points: Point[] = values.map((value, i) => [x(i), y(value)]);
  const low = Math.floor(cut);
  const [ax, ay] = points[low] ?? [0, 0];
  const [bx, by] = points[low + 1] ?? [ax, ay];
  const edge: Point = [ax + (bx - ax) * (cut - low), ay + (by - ay) * (cut - low)];
  const changed = old ? truth.flatMap((value, i) => (value === believed[i] ? [] : [i])) : [];
  return (
    <>
      <AxisY plot={plot} base={y(0)} ticks={y.ticks(4).map((value) => ({ at: y(value), label: formatNumber(value) }))} />
      <line className="sp-back-issues-now" x1={edge[0]} x2={edge[0]} y1={plot.top} y2={plot.bottom} />
      {old && <path className="sp-back-issues-later" d={line(truth.map((value, i): Point => [x(i), y(value)]))} />}
      {/* Keyed by the issue, so the ghosts leave the page again every time the date changes. */}
      <g key={issue}>
        {changed.map((i, n) => (
          <g key={i} style={vars({ '--i': n, '--from': `${y(believed[i] ?? 0) - y(truth[i] ?? 0)}px` })}>
            <line className="sp-back-issues-wake" x1={x(i)} x2={x(i)} y1={y(believed[i] ?? 0)} y2={y(truth[i] ?? 0)} />
            <g className="sp-back-issues-ghost">
              <circle cx={x(i)} cy={y(truth[i] ?? 0)} r={4.5} />
            </g>
          </g>
        ))}
      </g>
      <path className="sp-back-issues-guess" d={line([edge, ...points.slice(low + 1)])} />
      <path className="sp-back-issues-fact" d={line([...points.slice(0, low + 1), edge])} />
      {points.slice(0, Math.round(cut) + 1).map(([px, py], i) => <circle key={i} className="sp-back-issues-dot" cx={px} cy={py} r={3.5} />)}
      <g className="sp-axis" textAnchor="middle">
        {steps.map((step, i) => (i % 2 ? null : <text key={step} x={x(i)} y={plot.bottom + 18}>{step}</text>))}
      </g>
    </>
  );
}
