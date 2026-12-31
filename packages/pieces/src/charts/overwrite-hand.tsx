'use client';

import { useRef, useState, type ComponentProps } from 'react';
import { Chart } from '../kit/chart.tsx';
import { useFrame } from '../kit/live.ts';
import { formatNumber, nice } from '../kit/scale.ts';
import { onCircle, ring } from '../kit/shape.ts';
import { createSpring } from '../kit/spring.ts';
import { Style, classes } from '../kit/style.tsx';

const css = `
.sp-overwrite-hand-top{display:flex;align-items:center;justify-content:space-between;gap:12px;font-size:13px;color:var(--sp-quiet)}
.sp-overwrite-hand-key{display:flex;gap:14px}
.sp-overwrite-hand-key span{display:inline-flex;align-items:center;gap:6px}
.sp-overwrite-hand-key i{width:11px;height:11px;border-radius:3px;background:var(--sp-1)}
.sp-overwrite-hand-key span+span i{background:none;border:1.5px solid var(--sp-edge)}
.sp-overwrite-hand-pause{min-height:36px;min-width:72px;padding:0 12px;border-radius:9px;border:1.5px solid var(--sp-edge);color:var(--sp-ink);font-size:13px;font-weight:600;transition:scale var(--sp-press)}
.sp-overwrite-hand-pause:active{scale:.95}
.sp-overwrite-hand-old{fill:none;stroke:var(--sp-edge);stroke-width:1.25}
.sp-overwrite-hand-new{fill:var(--sp-1)}
.sp-overwrite-hand-new[data-active],.sp-overwrite-hand-old[data-active]{stroke:var(--sp-ink);stroke-width:2}
.sp-overwrite-hand-ring{fill:none;stroke:var(--sp-line)}
.sp-overwrite-hand-hand{stroke:var(--sp-ink);stroke-width:2.5;stroke-linecap:round}
.sp-overwrite-hand-nib{fill:var(--sp-card);stroke:var(--sp-ink);stroke-width:2.5}
.sp-chart .sp-overwrite-hand-big{font-size:28px;font-weight:700;letter-spacing:-.02em}
.sp-chart .sp-overwrite-hand-small{fill:var(--sp-quiet)}
.sp-chart .sp-overwrite-hand-scale{paint-order:stroke;stroke:var(--sp-paper);stroke-width:4}
@media (prefers-reduced-motion:reduce){.sp-overwrite-hand-pause{transition:none}}
@media (forced-colors:active){.sp-overwrite-hand-new{fill:CanvasText}.sp-overwrite-hand-key i{forced-color-adjust:none}}
`;

/** Seconds for the hand to go round, to rest on the full day, and to wipe it. */
const WRITE = 12;
const REST = 3;
const WIPE = 0.6;
/** The hour the hand stands at before it moves, also in the server's picture. */
const FIRST = 6;
const HOLE = 50;
const DIAL = 340;

export interface OverwriteHandProps extends Omit<ComponentProps<'figure'>, 'children'> {
  /** What the dial shows, in words. */
  label: string;
  /** Today's numbers, one for each of the 24 hours. */
  today: readonly number[];
  /** The same hours yesterday. */
  yesterday: readonly number[];
  /** What a value counts, such as “orders”. */
  unit: string;
}

const hourName = (hour: number): string => `${String(hour).padStart(2, '0')}:00`;
const sum = (values: readonly number[]): number => values.reduce((total, value) => total + value, 0);

/** A clock hand goes round a day and writes today's bars over the outlines of yesterday's, its pen riding out to each new height. */
export function OverwriteHand({ label, today, yesterday, unit, className, ...props }: OverwriteHandProps) {
  const max = nice([0, Math.max(1, ...today, ...yesterday)], { count: 3, zero: true })[1];
  const [hand, setHand] = useState({ hour: FIRST, pen: (today[FIRST] ?? 0) / max, ink: 1 });
  const [paused, setPaused] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const run = useRef({ time: (FIRST / 24) * WRITE, pen: createSpring((today[FIRST] ?? 0) / max, { bounce: 0.15, duration: 260 }) });

  const wake = useFrame(box, ({ delta, still }) => {
    if (still) {
      setHand({ hour: 24, pen: (today[23] ?? 0) / max, ink: 1 });
      return false;
    }
    if (paused) return false;
    const clock = run.current;
    clock.time = (clock.time + delta) % (WRITE + REST + WIPE);
    const hour = Math.min(24, (clock.time / WRITE) * 24);
    clock.pen.target = (today[Math.floor(hour) % 24] ?? 0) / max;
    setHand({ hour, pen: clock.pen.step({ delta, still }), ink: Math.min(1, (WRITE + REST + WIPE - clock.time) / WIPE) });
  });

  const resting = hand.hour >= 24;
  const change = sum(today) - sum(yesterday);

  return (
    <>
      <Style name="overwrite-hand">{css}</Style>
      <Chart
        {...props}
        label={label}
        className={classes('sp-overwrite-hand', className)}
        height={DIAL}
        margin={{ top: 0, right: 0, bottom: 0, left: 0 }}
        initialWidth={320}
        table={{ columns: ['Hour', `${unit} today`, `${unit} yesterday`], rows: today.map((value, hour) => [hourName(hour), value, yesterday[hour] ?? 0]) }}
        explore={({ width, height }) => ({
          count: 24,
          at: (hour) => onCircle((hour + 0.5) / 24, HOLE + 50, width / 2, height / 2),
          find: (x, y) => Math.floor(((Math.atan2(x - width / 2, height / 2 - y) / (2 * Math.PI) + 1) % 1) * 24),
          text: (hour) => `${hourName(hour)}: ${today[hour]} ${unit} today, ${yesterday[hour]} yesterday`,
          tip: (hour) => (
            <>
              <b>{`${today[hour]} ${unit}`}</b>
              {`${hourName(hour)}, yesterday ${yesterday[hour]}`}
            </>
          ),
        })}
        before={() => (
          <div className="sp-overwrite-hand-top" ref={box}>
            <span className="sp-overwrite-hand-key">
              <span>
                <i />
                Today
              </span>
              <span>
                <i />
                Yesterday
              </span>
            </span>
            <button
              type="button"
              className="sp-overwrite-hand-pause"
              onClick={() => {
                setPaused(!paused);
                wake();
              }}
            >
              {paused ? 'Play' : 'Pause'}
            </button>
          </div>
        )}
      >
        {(plot) => {
          const outer = Math.min(plot.width / 2 - 24, plot.height / 2 - 22);
          const reach = (share: number): number => HOLE + share * (outer - HOLE);
          const angle = hand.hour / 24;
          const [tipX, tipY] = onCircle(angle, outer + 6);
          const [rootX, rootY] = onCircle(angle, HOLE - 6);
          const [nibX, nibY] = onCircle(angle, reach(hand.pen));
          const shown = plot.active ?? Math.min(23, Math.floor(hand.hour));
          const whole = resting && plot.active === null;
          return (
            <g transform={`translate(${plot.width / 2} ${plot.height / 2})`}>
              {[max / 2, max].map((value) => (
                <circle key={value} className="sp-overwrite-hand-ring" r={reach(value / max)} />
              ))}
              <g className="sp-axis" textAnchor="middle">
                {[0, 6, 12, 18].map((hour) => {
                  const [x, y] = onCircle(hour / 24, outer + 14);
                  return (
                    <text key={hour} x={x} y={y} dy=".35em">
                      {String(hour).padStart(2, '0')}
                    </text>
                  );
                })}
                {[max / 2, max].map((value) => {
                  const [x, y] = onCircle(1.4 / 24, reach(value / max));
                  return (
                    <text key={value} className="sp-overwrite-hand-scale" x={x} y={y} dy=".35em">
                      {value}
                    </text>
                  );
                })}
              </g>
              {yesterday.map((value, hour) => (
                <path key={hour} className="sp-overwrite-hand-old" data-active={plot.active === hour || undefined} d={ring(hour / 24, (hour + 1) / 24, HOLE, reach(value / max), 3)} />
              ))}
              <g opacity={hand.ink}>
                {today.map((value, hour) =>
                  hand.hour <= hour + 0.05 ? null : (
                    <path key={hour} className="sp-overwrite-hand-new" data-active={plot.active === hour || undefined} d={ring(hour / 24, Math.min(hand.hour, hour + 1) / 24, HOLE, reach(value / max), 3)} />
                  ),
                )}
              </g>
              <line className="sp-overwrite-hand-hand" x1={rootX} y1={rootY} x2={tipX} y2={tipY} />
              <circle className="sp-overwrite-hand-nib" cx={nibX} cy={nibY} r="5" />
              <g textAnchor="middle">
                <text className="sp-overwrite-hand-small" y="-21">
                  {whole ? 'All day' : hourName(shown)}
                </text>
                <text className="sp-overwrite-hand-big" y="9">
                  {formatNumber(whole ? sum(today) : (today[shown] ?? 0))}
                </text>
                <text className="sp-overwrite-hand-small" y="28">
                  {whole ? `${change < 0 ? '−' : '+'}${formatNumber(Math.abs(change))}` : `was ${yesterday[shown] ?? 0}`}
                </text>
              </g>
            </g>
          );
        }}
      </Chart>
    </>
  );
}
