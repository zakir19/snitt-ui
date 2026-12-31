'use client';

import { useEffect, useRef, useState, type ComponentProps } from 'react';
import { useSize } from '../kit/live.ts';
import { extent, formatNumber, linear } from '../kit/scale.ts';
import { line } from '../kit/shape.ts';
import { Style, classes } from '../kit/style.tsx';

// lint-ok: physical - time runs left to right in a chart
const css = `
.sp-peeled-season{position:relative;width:100%;height:880px;color:var(--sp-ink);direction:ltr}
.sp-peeled-season-stage{position:sticky;top:0;padding-block:4px}
.sp-peeled-season-stage svg{width:100%;overflow:visible}
.sp-peeled-season-sheet{fill:var(--sp-card);stroke:var(--sp-line);stroke-width:1}
.sp-peeled-season-line{fill:none;stroke-width:2;stroke-linejoin:round;stroke-linecap:round}
.sp-peeled-season text{fill:var(--sp-ink);font-size:13px;font-weight:650}
.sp-peeled-season text.sp-peeled-season-over{paint-order:stroke;stroke:var(--sp-card);stroke-width:8px;stroke-linejoin:round}
.sp-peeled-season text.sp-peeled-season-small{fill:var(--sp-quiet);font-size:12px;font-weight:400}
.sp-peeled-season-zero{stroke:var(--sp-edge);stroke-width:1;stroke-dasharray:2 4}
.sp-peeled-season-note{display:flex;justify-content:space-between;gap:8px;font-size:12px;color:var(--sp-quiet);padding:6px 2px 0}
@media (forced-colors:active){.sp-peeled-season-line{stroke:CanvasText}}
`;

export interface PeeledSeasonProps extends Omit<ComponentProps<'figure'>, 'children'> {
  /** What the chart shows, in words. */
  label: string;
  /** One value per day, oldest first. */
  values: readonly number[];
  /** What a value counts. */
  unit: string;
}

const clamp = (value: number): number => Math.max(0, Math.min(1, value));
const ease = (value: number): number => value * value * (3 - 2 * value);
const mean = (list: readonly number[]): number => list.reduce((sum, value) => sum + value, 0) / (list.length || 1);
const HEIGHT = 344;
/** The sheet for the trend, and the room a sheet needs for its name. */
const MAIN = 170;
const HEAD = 26;

/** Splits a daily series into a trend, what repeats every week, and the rest. The three always add up to the series. */
function peel(values: readonly number[]): { trend: number[]; week: number[]; rest: number[] } {
  // A week around each day. Near the ends the window is moved inwards, so it is still a whole week.
  const trend = values.map((_, i) => {
    const from = Math.max(0, Math.min(values.length - 7, i - 3));
    return mean(values.slice(from, from + 7));
  });
  const days = Array.from({ length: 7 }, (_, day) => mean(values.flatMap((value, i) => (i % 7 === day ? [value - (trend[i] ?? 0)] : []))));
  const level = mean(days);
  const week = values.map((_, i) => (days[i % 7] ?? 0) - level);
  return { trend: trend.map((value) => value + level), week, rest: values.map((value, i) => value - (trend[i] ?? 0) - level - (week[i] ?? 0)) };
}

/** One jagged line that peels into three sheets while you scroll: the trend, the weekly rhythm and what is left over. Scrolling back adds them up again. */
export function PeeledSeason({ label, values, unit, className, ...props }: PeeledSeasonProps) {
  const root = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const { width } = useSize(stage, { width: 320, height: HEIGHT });
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const element = root.current;
    if (!element) return;
    let port = element.parentElement;
    while (port && !/auto|scroll/.test(getComputedStyle(port).overflowY)) port = port.parentElement;
    const read = (): void => {
      const box = element.getBoundingClientRect();
      const top = port ? port.getBoundingClientRect().top : 0;
      const room = box.height - (stage.current?.offsetHeight ?? HEIGHT);
      setProgress(Math.round(clamp((top - box.top) / (room || 1)) * 200) / 200);
    };
    const target: Window | HTMLElement = port ?? window;
    target.addEventListener('scroll', read, { passive: true });
    read();
    return () => target.removeEventListener('scroll', read);
  }, []);

  const { trend, week, rest } = peel(values);
  const [low, high] = extent(values);
  const far = (list: readonly number[]): number => Math.max(1, ...list.map(Math.abs));
  const [farWeek, farRest] = [far(week), far(rest)];
  // One scale for all three sheets, so their wiggles can be compared.
  const unitSize = Math.min((MAIN - 40) / (high - low || 1), (HEIGHT - MAIN - 2 * HEAD - 16) / (2 * (farWeek + farRest)));
  const weekTop = MAIN + 6;
  const restTop = weekTop + HEAD + 2 * farWeek * unitSize + 6;
  const x = linear([0, Math.max(1, values.length - 1)], [12, width - 12]);
  const first = ease(clamp(progress / 0.5));
  const second = ease(clamp((progress - 0.42) / 0.5));
  const whole = (value: number): number => MAIN - 14 - (value - low) * unitSize;
  const top = trend.map((value, i) => value + (1 - first) * (week[i] ?? 0) + (1 - second) * (rest[i] ?? 0));
  const middle = whole(mean(values));
  const weekZero = middle + (weekTop + HEAD + farWeek * unitSize - middle) * first;
  const restZero = middle + (restTop + HEAD + farRest * unitSize - middle) * second;
  const change = (trend.at(-1) ?? 0) - (trend[0] ?? 0);
  const sheets = [
    { y: 2, height: MAIN, shown: first },
    { y: weekTop, height: HEAD + 2 * farWeek * unitSize, shown: first },
    { y: restTop, height: HEAD + 2 * farRest * unitSize, shown: second },
  ];

  return (
    <>
      <Style name="peeled-season">{css}</Style>
      <figure aria-label={label} {...props} ref={root} className={classes('sp sp-peeled-season', className)}>
        <div className="sp-peeled-season-stage" ref={stage}>
          <svg viewBox={`0 0 ${width} ${HEIGHT}`} height={HEIGHT} preserveAspectRatio="none" aria-hidden="true">
            {sheets.map(({ y, height, shown }, i) => (
              <rect key={i} className="sp-peeled-season-sheet" x="1" y={y + (1 - shown) * 10} width={width - 2} height={height} rx="12" opacity={shown} />
            ))}
            <text x="12" y="22">{first > 0.5 ? (second > 0.5 ? 'Trend' : 'Trend and noise') : `${unit[0]?.toUpperCase()}${unit.slice(1)} per day`}</text>
            <text x={width - 12} y="22" textAnchor="end" className="sp-peeled-season-small" opacity={second}>{`${change >= 0 ? '+' : '−'}${formatNumber(Math.abs(Math.round(change)))} in all`}</text>
            <path className="sp-peeled-season-line" style={{ stroke: 'var(--sp-ink)' }} d={line(top.map((value, i) => [x(i), whole(value)]))} />
            <g opacity={clamp(first * 3)}>
              <line className="sp-peeled-season-zero" x1="12" x2={width - 12} y1={weekZero} y2={weekZero} />
              <path className="sp-peeled-season-line" style={{ stroke: 'var(--sp-1)' }} d={line(week.map((value, i) => [x(i), weekZero - value * unitSize * first]))} />
            </g>
            <g opacity={clamp(second * 3)}>
              <line className="sp-peeled-season-zero" x1="12" x2={width - 12} y1={restZero} y2={restZero} />
              <path className="sp-peeled-season-line" style={{ stroke: 'var(--sp-8)' }} d={line(rest.map((value, i) => [x(i), restZero - value * unitSize * second]))} />
            </g>
            {/* Painted last, so a line on its way past goes behind the name and not through it. */}
            <text x="12" y={weekTop + 17} className="sp-peeled-season-over" opacity={first}>Weekly rhythm</text>
            <text x={width - 12} y={weekTop + 17} textAnchor="end" className="sp-peeled-season-small sp-peeled-season-over" opacity={first}>{`up to ±${formatNumber(Math.round(farWeek))}`}</text>
            <text x="12" y={restTop + 17} className="sp-peeled-season-over" opacity={second}>Left over</text>
            <text x={width - 12} y={restTop + 17} textAnchor="end" className="sp-peeled-season-small sp-peeled-season-over" opacity={second}>{`up to ±${formatNumber(Math.round(farRest))}`}</text>
          </svg>
          <p className="sp-peeled-season-note" aria-hidden="true">
            <span>{`${values.length} days, ${formatNumber(low)} to ${formatNumber(high)} ${unit}`}</span>
            <span>{progress < 0.9 ? 'Scroll to peel' : 'Scroll back to add up'}</span>
          </p>
        </div>
        <div className="sp-sr">
          <table>
            <caption>{label}</caption>
            <thead>
              <tr>
                <th scope="col">Day</th>
                <th scope="col">{unit}</th>
                <th scope="col">Trend</th>
                <th scope="col">Weekly rhythm</th>
                <th scope="col">Left over</th>
              </tr>
            </thead>
            <tbody>
              {values.map((value, i) => (
                <tr key={i}>
                  <th scope="row">{i + 1}</th>
                  <td>{formatNumber(value)}</td>
                  <td>{formatNumber(Math.round(trend[i] ?? 0))}</td>
                  <td>{formatNumber(Math.round(week[i] ?? 0))}</td>
                  <td>{formatNumber(Math.round(rest[i] ?? 0))}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </figure>
    </>
  );
}
