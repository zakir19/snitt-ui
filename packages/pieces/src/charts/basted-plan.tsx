'use client';

import { useRef, useState, type ComponentProps } from 'react';
import { AxisX, AxisY, Chart, type Plot } from '../kit/chart.tsx';
import { useFrame } from '../kit/live.ts';
import { linear, nice } from '../kit/scale.ts';
import { createSpring } from '../kit/spring.ts';
import { Style, classes } from '../kit/style.tsx';

const css = `
.sp-basted-plan-top{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:6px}
.sp-basted-plan-top b{display:block;font-size:17px;line-height:1.3}
.sp-basted-plan-top span{font-size:13px;color:var(--sp-quiet)}
.sp-basted-plan-pause{flex:none;min-height:36px;min-width:72px;padding:0 12px;border-radius:9px;border:1.5px solid var(--sp-edge);font-size:13px;font-weight:600;transition:scale var(--sp-press)}
.sp-basted-plan-pause:active{scale:.95}
.sp-basted-plan-thread{fill:none;stroke:var(--sp-edge);stroke-width:2;stroke-linecap:round;stroke-dasharray:6 4;transition:stroke 160ms,stroke-width 160ms}
.sp-basted-plan-thread[data-state=met]{stroke:var(--sp-1);stroke-width:3.5;stroke-dasharray:none}
.sp-basted-plan-thread[data-state=short]{stroke:var(--sp-bad);stroke-width:2.5;stroke-dasharray:none}
.sp-basted-plan-hole{fill:var(--sp-card);stroke:var(--sp-edge);stroke-width:1.5}
.sp-basted-plan-made{fill:var(--sp-ink);stroke:var(--sp-paper);stroke-width:2}
.sp-basted-plan-made[data-met]{fill:var(--sp-quiet)}
.sp-basted-plan-needle{fill:var(--sp-ink);stroke:var(--sp-card);stroke-width:1}
.sp-basted-plan-eye{fill:var(--sp-card)}
.sp-basted-plan-tail{fill:none;stroke:var(--sp-1);stroke-width:2;stroke-linecap:round}
.sp-chart .sp-basted-plan-miss{fill:var(--sp-bad-ink);font-weight:700}
@media (prefers-reduced-motion:reduce){.sp-basted-plan-pause{transition:none}}
@media (forced-colors:active){.sp-basted-plan-thread{stroke:CanvasText}.sp-basted-plan-made{fill:CanvasText}}
`;

/** Seconds between two days arriving, and how long the finished seam rests. */
const DAY = 0.75;
const REST = 4;
/** How far a stitch hangs before its day has come, in pixels. */
const SLACK = 11;

export interface BastedPlanProps extends Omit<ComponentProps<'figure'>, 'children'> {
  /** What is planned and made, in words. */
  label: string;
  /** One entry per day, oldest first. */
  days: readonly { name: string; plan: number; actual: number }[];
  /** What a value counts, such as “repairs”. */
  unit: string;
}

/** A plan tacked on in long loose stitches. Each day that arrives pulls its stitch tight, or leaves it hanging as far down as the plan was missed. */
export function BastedPlan({ label, days, unit, className, ...props }: BastedPlanProps) {
  const count = days.length;
  const max = nice([0, Math.max(1, ...days.flatMap((day) => [day.plan, day.actual]))], { count: 4, zero: true })[1];
  // The server shows the whole seam sewn. In the browser it is sewn again from half way.
  const [show, setShow] = useState(() => ({ sewn: count, pull: days.map(() => 1) }));
  const [paused, setPaused] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const run = useRef({ time: 4 * DAY, springs: days.map((_, index) => createSpring(index < 4 ? 1 : 0, { bounce: 0.4, duration: 380 })) });

  const wake = useFrame(box, ({ delta, still }) => {
    if (still) {
      setShow({ sewn: count, pull: days.map(() => 1) });
      return false;
    }
    if (paused) return false;
    const state = run.current;
    state.time = (state.time + delta) % (count * DAY + REST);
    const sewn = Math.min(count, Math.floor(state.time / DAY));
    const pull = state.springs.map((spring, index) => {
      spring.target = index < sewn ? 1 : 0;
      return spring.step({ delta, still });
    });
    setShow({ sewn, pull });
  });

  const scales = (plot: Plot) => ({ x: linear([-0.5, count - 0.5], [plot.left, plot.right]), y: linear([0, max], [plot.bottom, plot.top]) });
  const latest = days[Math.max(0, show.sewn - 1)];
  const met = days.slice(0, show.sewn).filter((day) => day.actual >= day.plan).length;

  return (
    <>
      <Style name="basted-plan">{css}</Style>
      <Chart
        {...props}
        label={label}
        className={classes('sp-basted-plan', className)}
        height={260}
        margin={{ top: 14, right: 8, bottom: 26, left: 30 }}
        table={{ columns: ['Day', 'Planned', 'Made'], rows: days.map((day) => [day.name, day.plan, day.actual]) }}
        explore={(plot) => ({
          count,
          at: (index) => [scales(plot).x(index), scales(plot).y(days[index]?.plan ?? 0)],
          text: (index) => `${days[index]?.name}: ${days[index]?.actual} ${unit} made, ${days[index]?.plan} planned`,
          tip: (index) => (
            <>
              <b>{`${days[index]?.actual} ${unit}, ${days[index]?.plan} planned`}</b>
              {days[index]?.name}
            </>
          ),
        })}
        before={() => (
          <div className="sp-basted-plan-top" ref={box}>
            <div>
              <b>{show.sewn && latest ? `${latest.actual} ${unit}, ${latest.plan} planned` : `The plan for ${unit}`}</b>
              <span>{show.sewn && latest ? `${latest.name}. ${met} of ${show.sewn} days met` : `${count} days tacked on`}</span>
            </div>
            <button
              type="button"
              className="sp-basted-plan-pause"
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
          const { x, y } = scales(plot);
          // Where the plan runs half way between two days. A stitch goes from one such hole to the next.
          const hole = (index: number): [number, number] => {
            const before = days[Math.max(0, index - 1)]?.plan ?? 0;
            const after = days[Math.min(count - 1, index)]?.plan ?? 0;
            return [x(index - 0.5), y((before + after) / 2)];
          };
          const needle = Math.max(0, show.sewn - 1);
          const [nx, ny] = hole(needle + 1);
          return (
            <>
              <AxisY plot={plot} base={y(0)} ticks={y.ticks(4).map((value) => ({ at: y(value), label: String(value) }))} />
              <AxisX plot={plot} ticks={days.map((day, index) => ({ at: x(index), label: day.name }))} />
              {days.map((day, index) => {
                const [ax, ay] = hole(index);
                const [bx, by] = hole(index + 1);
                const short = day.actual < day.plan;
                const pull = show.pull[index] ?? 0;
                const middle = (ay + by) / 2;
                // A missed stitch hangs down to what was made.
                const sag = SLACK + ((short ? y(day.actual) - middle : 0) - SLACK) * pull;
                const inset = 2.5;
                return (
                  <path
                    key={day.name}
                    className="sp-basted-plan-thread"
                    data-state={index < show.sewn ? (short ? 'short' : 'met') : undefined}
                    // A belly like a loose thread's: it leaves each hole sideways and rounds off below. It reaches three quarters of its handles.
                    d={`M${ax + inset} ${ay}C${ax - 4 * pull} ${ay + sag / 0.75} ${bx + 4 * pull} ${by + sag / 0.75} ${bx - inset} ${by}`}
                  />
                );
              })}
              {Array.from({ length: count + 1 }, (_, index) => {
                const [hx, hy] = hole(index);
                return <circle key={index} className="sp-basted-plan-hole" cx={hx} cy={hy} r="2.500" />;
              })}
              {days.map((day, index) =>
                index < show.sewn ? (
                  <g key={day.name} opacity={Math.max(0, Math.min(1, show.pull[index] ?? 0))}>
                    <circle className="sp-basted-plan-made" data-met={day.actual >= day.plan || undefined} cx={x(index)} cy={y(day.actual)} r={day.actual < day.plan ? 4.5 : 3.5} />
                    {day.actual < day.plan && (
                      <text className="sp-basted-plan-miss" x={x(index)} y={y(day.actual) + 18} textAnchor="middle">
                        {`−${day.plan - day.actual}`}
                      </text>
                    )}
                  </g>
                ) : null,
              )}
              {show.sewn > 0 && show.sewn < count && (
                <g style={{ translate: `${nx}px ${ny}px` }}>
                  <g transform="rotate(-56)">
                    <path className="sp-basted-plan-tail" d="M34 0C46 18 14 20 0 0" />
                    <path className="sp-basted-plan-needle" d="M1 0L14 -2.500L36 -3.500a3.500 3.500 0 0 1 0 7L14 2.500Z" />
                    <ellipse className="sp-basted-plan-eye" cx="33.500" cy="0" rx="3.500" ry="1.300" />
                  </g>
                </g>
              )}
            </>
          );
        }}
      </Chart>
    </>
  );
}
