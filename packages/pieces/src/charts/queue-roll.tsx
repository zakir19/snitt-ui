'use client';

import { useRef, useState, type ComponentProps } from 'react';
import { AxisY, Chart, type Plot } from '../kit/chart.tsx';
import { useFrame } from '../kit/live.ts';
import { linear, nice } from '../kit/scale.ts';
import { vars } from '../kit/split.tsx';
import { Style, classes } from '../kit/style.tsx';

const css = `
.sp-queue-roll-top{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:6px}
.sp-queue-roll-top b{display:block;font-size:40px;line-height:1;letter-spacing:-.03em}
.sp-queue-roll-top span{font-size:13px;color:var(--sp-quiet)}
.sp-queue-roll-pause{flex:none;min-height:36px;min-width:72px;padding:0 12px;border-radius:9px;border:1.5px solid var(--sp-edge);font-size:13px;font-weight:600;transition:scale var(--sp-press)}
.sp-queue-roll-pause:active{scale:.95}
/* Tickets only travel once the roll is running, so nothing slides about while the chart takes its size. */
.sp-queue-roll[data-fed] .sp-queue-roll-ticket{transition:translate 520ms cubic-bezier(.3,.1,.2,1)}
.sp-queue-roll-stub{fill:var(--sp-card);stroke:var(--sp-edge);stroke-width:1.5}
.sp-queue-roll-crest{stroke:var(--sp-1);stroke-width:2.5}
.sp-queue-roll-perf{stroke:var(--sp-edge);stroke-width:2;stroke-linecap:round;stroke-dasharray:0 5}
.sp-queue-roll-ticket[data-new] .sp-queue-roll-stub{fill:var(--sp-tone);stroke:var(--sp-tone)}
.sp-chart .sp-queue-roll-ticket text{font-weight:600}
.sp-chart .sp-queue-roll-ticket[data-new] text{fill:var(--sp-on-tone)}
.sp-queue-roll-feed{animation:sp-queue-roll-feed 520ms cubic-bezier(.3,.1,.2,1) both}
.sp-queue-roll-torn{transform-box:fill-box;transform-origin:100% 100%;animation:sp-queue-roll-tear 760ms 440ms both}
.sp-queue-roll-body{fill:var(--sp-soft);stroke:var(--sp-ink);stroke-width:2}
.sp-queue-roll-mouth{fill:var(--sp-ink)}
.sp-queue-roll-feeding{fill:none;stroke-linecap:round}
.sp-queue-roll-spool{transform-box:fill-box;transform-origin:center;transition:rotate 520ms cubic-bezier(.3,.1,.2,1)}
.sp-queue-roll-spool circle{fill:var(--sp-card);stroke:var(--sp-edge);stroke-width:1.5}
.sp-queue-roll-spool path{stroke:var(--sp-ink);stroke-width:2.5;stroke-linecap:round}
.sp-queue-roll-bar{fill:var(--sp-ink)}
@keyframes sp-queue-roll-feed{from{translate:var(--w) 0}}
@keyframes sp-queue-roll-tear{0%{rotate:0deg}25%{rotate:-9deg;translate:-3px -2px;animation-timing-function:cubic-bezier(.5,0,1,.6)}60%{opacity:1}to{rotate:-24deg;translate:-6px 52px;opacity:0}}
@media (prefers-reduced-motion:reduce){.sp-queue-roll-pause,.sp-queue-roll[data-fed] .sp-queue-roll-ticket,.sp-queue-roll-spool{transition:none}.sp-queue-roll-feed{animation:none}.sp-queue-roll-torn{display:none}}
@media (forced-colors:active){.sp-queue-roll-stub{fill:Canvas;stroke:CanvasText}.sp-queue-roll-body{fill:Canvas;stroke:CanvasText}}
`;

export interface QueueRollProps extends Omit<ComponentProps<'figure'>, 'children'> {
  /** What is counted, in words. */
  label: string;
  /** How many wait at a step. Step `now` is the newest when the roll starts. */
  waiting: (step: number) => number;
  /** The step it is when the roll starts. */
  now?: number;
  /** Seconds between two tickets. */
  every?: number;
  /** What one step is, for the labels, such as “min”. */
  step?: string;
}

const WIDE = 30;
const MOUTH = 40;
/** Room beyond the tear bar for the ticket that falls. */
const SPILL = WIDE + 2;

/** A ticket, with a bite out of every corner. */
const stub = (width: number, height: number): string => {
  const bite = Math.min(4, height / 2);
  return `M${bite} ${-height}H${width - bite}A${bite} ${bite} 0 0 0 ${width} ${bite - height}V${-bite}A${bite} ${bite} 0 0 0 ${width - bite} 0H${bite}A${bite} ${bite} 0 0 0 0 ${-bite}V${bite - height}A${bite} ${bite} 0 0 0 ${bite} ${-height}Z`;
};

/** A dispenser feeds a roll of tickets as high as the queue is long, and the oldest ticket tears off at the far end. */
export function QueueRoll({ label, waiting, now = 40, every = 1.6, step = 'min', className, ...props }: QueueRollProps) {
  const [head, setHead] = useState(now);
  const [paused, setPaused] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const since = useRef(every * 0.75);

  const wake = useFrame(box, ({ delta, still }) => {
    if (paused || still) return false;
    since.current += delta;
    if (since.current < every) return;
    since.current = 0;
    setHead((old) => old + 1);
  });

  const slots = (plot: Plot): number => Math.max(3, Math.floor((plot.right - plot.left - MOUTH - SPILL) / WIDE));
  // One scale for as long as it runs, from the steps around the start.
  const max = nice([0, Math.max(1, ...Array.from({ length: 60 }, (_, index) => waiting(now - 12 + index)))], { count: 3, zero: true })[1];
  const current = waiting(head);
  const change = current - waiting(head - 5);
  const recent = Array.from({ length: 9 }, (_, index) => head - 8 + index);

  return (
    <>
      <Style name="queue-roll">{css}</Style>
      <Chart
        {...props}
        label={label}
        className={classes('sp-queue-roll', className)}
        data-fed={head > now || undefined}
        height={240}
        margin={{ top: 14, right: 0, bottom: 28, left: 28 }}
        initialWidth={320}
        table={{ columns: [`${step} ago`, 'Waiting'], rows: recent.map((at) => [head - at, waiting(at)]) }}
        explore={(plot) => {
          const count = slots(plot);
          const first = head - count + 1;
          const edge = plot.right - MOUTH - count * WIDE;
          return {
            count,
            at: (index) => [edge + index * WIDE + WIDE / 2, linear([0, max], [plot.bottom, plot.top])(waiting(first + index))],
            text: (index) => `${count - 1 - index} ${step} ago: ${waiting(first + index)} waiting`,
          };
        }}
        before={() => (
          <div className="sp-queue-roll-top" ref={box}>
            <div>
              <b>{current}</b>
              <span>{`waiting, ${change < 0 ? `down ${-change}` : change > 0 ? `up ${change}` : 'no change'} in 5 ${step}`}</span>
            </div>
            <button
              type="button"
              className="sp-queue-roll-pause"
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
          const count = slots(plot);
          const first = head - count + 1;
          // The roll runs from the dispenser to the tear bar. What room is left over stays beyond the bar.
          const edge = plot.right - MOUTH - count * WIDE;
          const y = linear([0, max], [plot.bottom, plot.top]);
          const fed = head > now;
          return (
            <>
              <AxisY plot={{ ...plot, right: plot.right - MOUTH }} base={y(0)} ticks={y.ticks(3).map((value) => ({ at: y(value), label: String(value) }))} />
              {Array.from({ length: count + (fed ? 1 : 0) }, (_, index) => {
                const at = head - index;
                const torn = at < first;
                const value = waiting(at);
                const tall = plot.bottom - y(value);
                return (
                  <g key={at} className="sp-queue-roll-ticket" style={{ translate: `${torn ? edge - WIDE - 2 : edge + (at - first) * WIDE}px ${plot.bottom}px` }} data-new={at === head || undefined}>
                    <g className={torn ? 'sp-queue-roll-torn' : at === head && fed ? 'sp-queue-roll-feed' : undefined} style={vars({ '--w': `${WIDE}px` })}>
                        <path className="sp-queue-roll-stub" d={stub(WIDE, tall)} />
                        <path className="sp-queue-roll-crest" d={`M4 ${-tall}H${WIDE - 4}`} />
                        <path className="sp-queue-roll-perf" d={`M0 ${-tall + 6}V-6`} />
                        {tall > 22 && (
                          <text x={WIDE / 2} y={-tall + 17} textAnchor="middle">
                            {value}
                          </text>
                        )}
                    </g>
                  </g>
                );
              })}
              <g className="sp-axis" textAnchor="middle">
                {Array.from({ length: count }, (_, index) =>
                  (count - 1 - index) % 3 ? null : (
                    <text key={index} x={edge + index * WIDE + WIDE / 2} y={plot.bottom + 18}>
                      {index === count - 1 ? 'now' : `−${count - 1 - index} ${step}`}
                    </text>
                  ),
                )}
              </g>
              {/* A short toothed blade at the foot, so it never crosses a number. */}
              <path className="sp-queue-roll-bar" d={`M${edge - 4} ${plot.bottom + 4}V${plot.bottom - 24}l6 4l-4 4l4 4l-4 4l4 4l-4 4l4 4V${plot.bottom + 4}Z`} />
              <g transform={`translate(${plot.right - MOUTH} ${plot.top})`}>
                {/* A round head for the roll on a narrow case, standing on its foot. */}
                <path className="sp-queue-roll-body" d={`M1 ${plot.bottom - plot.top + 1}V22a${MOUTH / 2} ${MOUTH / 2} 0 0 1 ${MOUTH - 2} 0V${plot.bottom - plot.top + 1}Z`} />
                <path className="sp-queue-roll-bar" d={`M-3 ${plot.bottom - plot.top}h${MOUTH + 3}v6h-${MOUTH + 3}Z`} />
                <rect className="sp-queue-roll-mouth" x="-1" y={y(current) - plot.top - 3} width="5" height={y(0) - y(current) + 3} rx="2" />
                <g className="sp-queue-roll-spool" style={{ rotate: `${head * 70}deg` }}>
                  {/* A roll of paper seen end on, with the loose end to show it turning. */}
                  <circle cx={MOUTH / 2} cy="22" r="13" />
                  <circle cx={MOUTH / 2} cy="22" r="8.500" />
                  <circle cx={MOUTH / 2} cy="22" r="4" />
                  <path d={`M${MOUTH / 2} 9q9 1 11 8`} />
                </g>
                {/* The paper leaves the roll and goes down into the slot, at the height of the newest ticket. */}
                {['var(--sp-edge)', 'var(--sp-card)'].map((paint, index) => (
                  <path key={paint} className="sp-queue-roll-feeding" stroke={paint} strokeWidth={index ? 3 : 6} d={`M${MOUTH / 2 - 12} 24C4 34 1 ${y(current) - plot.top - 10} 0 ${y(current) - plot.top + 2}`} />
                ))}
              </g>
            </>
          );
        }}
      </Chart>
    </>
  );
}
