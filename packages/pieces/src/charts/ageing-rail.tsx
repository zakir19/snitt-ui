'use client';

import { useRef, useState, type ComponentProps } from 'react';
import { Chart, type Plot } from '../kit/chart.tsx';
import { useFrame } from '../kit/live.ts';
import { hash } from '../kit/random.ts';
import { linear } from '../kit/scale.ts';
import { Style, classes } from '../kit/style.tsx';

const css = `
.sp-ageing-rail-top{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:4px}
.sp-ageing-rail-top b{display:block;font-size:17px;line-height:1.3}
.sp-ageing-rail-top span{font-size:13px;color:var(--sp-quiet)}
.sp-ageing-rail-pause{flex:none;min-height:36px;min-width:72px;padding:0 12px;border-radius:9px;border:1.5px solid var(--sp-edge);font-size:13px;font-weight:600;transition:scale var(--sp-press)}
.sp-ageing-rail-pause:active{scale:.95}
.sp-ageing-rail-bar{fill:var(--sp-ink)}
.sp-ageing-rail-string{stroke:var(--sp-edge);stroke-width:1}
.sp-ageing-rail-slip{fill:var(--sp-card);stroke:var(--sp-edge);stroke-width:1.25}
.sp-ageing-rail-clip{fill:var(--sp-ink);stroke:var(--sp-paper);stroke-width:1}
.sp-ageing-rail-write{stroke:var(--sp-edge);stroke-width:2;stroke-linecap:round}
.sp-chart .sp-ageing-rail-number{font-weight:700}
.sp-ageing-rail-block{fill:var(--sp-1)}
.sp-ageing-rail-block[data-new]{fill:var(--sp-ink)}
.sp-ageing-rail-empty{fill:var(--sp-soft)}
@media (prefers-reduced-motion:reduce){.sp-ageing-rail-pause{transition:none}}
@media (forced-colors:active){.sp-ageing-rail-block{fill:CanvasText}.sp-ageing-rail-bar{fill:CanvasText}}
`;

export interface AgeingRailProps extends Omit<ComponentProps<'figure'>, 'children'> {
  /** What waits, in words. */
  label: string;
  /** Minutes between two new orders, on average. */
  gap?: number;
  /** Minutes a usual order takes. */
  usual?: number;
  /** Seconds of screen time for one minute. */
  speed?: number;
}

const BINS = 8;
const BIN = 3;
const OLDEST = BINS * BIN;
/** The histogram holds this many of the latest orders. */
const KEPT = 30;
const FALL = 1.1;
/** Every other slip hangs a whole slip lower, so none covers another's number. */
const LOW = 50;
const START = 120;

interface Order {
  number: number;
  came: number;
  takes: number;
}

const ticket = (number: number): number => (((number % 90) + 90) % 90) + 10;

/** Every order follows from its number, so the server and the browser agree on who is waiting. */
const order = (number: number, gap: number, usual: number): Order => ({
  number,
  came: number * gap + (hash(number, 1) - 0.5) * gap,
  // Most take about the usual time, a few take far longer.
  takes: Math.min(OLDEST - 0.5, 2 + (usual - 2) * (0.35 + hash(number, 2) * 1.1) + (hash(number, 3) > 0.86 ? usual * 0.9 : 0)),
});

/** Open orders creep along a kitchen rail as they age, and each one served drops straight down into a histogram of how long they waited. */
export function AgeingRail({ label, gap = 2.4, usual = 13, speed = 0.7, className, ...props }: AgeingRailProps) {
  const [time, setTime] = useState(START);
  const [paused, setPaused] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const clock = useRef(START);

  const wake = useFrame(box, ({ delta, still }) => {
    if (paused || still) return false;
    clock.current += delta / speed;
    setTime(clock.current);
  });

  const all = Array.from({ length: Math.ceil((OLDEST + gap) / gap) + KEPT + 4 }, (_, index) => order(Math.floor(time / gap) - index, gap, usual));
  const open = all.filter((item) => item.came <= time && time < item.came + item.takes).sort((a, b) => a.came - b.came);
  const done = all.filter((item) => item.came + item.takes <= time).sort((a, b) => b.came + b.takes - (a.came + a.takes)).slice(0, KEPT);
  const binOf = (item: Order): number => Math.floor(item.takes / BIN);
  const landed = done.filter((item) => time - item.came - item.takes >= FALL);
  const counts = Array.from({ length: BINS }, (_, bin) => landed.filter((item) => binOf(item) === bin).length);
  const oldest = open[0] ? Math.floor(time - open[0].came) : 0;
  const newestDone = done[0];
  const scales = (plot: Plot) => ({ x: linear([0, OLDEST], [plot.left, plot.right]), floor: plot.bottom });
  const names = counts.map((_, bin) => `${bin * BIN} to ${(bin + 1) * BIN} min`);

  return (
    <>
      <Style name="ageing-rail">{css}</Style>
      <Chart
        {...props}
        label={label}
        className={classes('sp-ageing-rail', className)}
        height={290}
        margin={{ top: 8, right: 4, bottom: 38, left: 4 }}
        initialWidth={320}
        table={{ columns: ['Waited', 'Orders served'], rows: names.map((name, bin) => [name, counts[bin] ?? 0]) }}
        explore={(plot) => ({
          count: BINS,
          at: (bin) => [scales(plot).x(bin * BIN + BIN / 2), plot.bottom - (counts[bin] ?? 0) * 11 - 6],
          text: (bin) => `${counts[bin]} of the last orders waited ${names[bin]}`,
          tip: (bin) => (
            <>
              <b>{`${counts[bin]} served`}</b>
              {`after ${names[bin]}`}
            </>
          ),
        })}
        before={() => (
          <div className="sp-ageing-rail-top" ref={box}>
            <div>
              <b>{`${open.length} open orders`}</b>
              <span>{`The oldest has waited ${oldest} min`}</span>
            </div>
            <button
              type="button"
              className="sp-ageing-rail-pause"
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
          const { x, floor } = scales(plot);
          const rail = plot.top + 6;
          const wide = x(BIN) - x(0);
          const slip = (item: Order, at: number, top: number, turn: number) => (
            <g key={item.number} transform={`translate(${at} ${top}) rotate(${turn})`}>
              <path className="sp-ageing-rail-slip" d="M-12 2H12V44l-4 -3l-4 3l-4 -3l-4 3l-4 -3l-4 3Z" />
              <rect className="sp-ageing-rail-clip" x="-5" y="-3" width="10" height="9" rx="2" />
              <text className="sp-ageing-rail-number" y="21" textAnchor="middle">
                {ticket(item.number)}
              </text>
              <path className="sp-ageing-rail-write" d="M-7 28H7M-7 34H3" />
            </g>
          );
          return (
            <>
              <rect className="sp-ageing-rail-bar" x={plot.left} y={rail - 4} width={plot.right - plot.left} height="6" rx="3" />
              {open.map((item) =>
                item.number & 1 ? <path key={item.number} className="sp-ageing-rail-string" d={`M${Math.max(plot.left + 12, x(time - item.came))} ${rail}v${LOW}`} /> : null,
              )}
              {/* Older slips lie on top, the way a cook pushes new ones in from the side. */}
              {[...open].reverse().map((item) => {
                const age = time - item.came;
                // It swings in as it is clipped on and then hangs still.
                const swing = age < 3 ? Math.sin(age * 5) * 14 * (1 - age / 3) : (hash(item.number, 4) - 0.5) * 5;
                return slip(item, Math.max(plot.left + 12, x(age)), rail + (item.number & 1) * LOW, swing);
              })}
              {counts.map((count, bin) => {
                const at = x(bin * BIN) + 2;
                const newest = newestDone && time - newestDone.came - newestDone.takes >= FALL && binOf(newestDone) === bin;
                return (
                  <g key={bin}>
                    <rect className="sp-ageing-rail-empty" x={at} y={floor - 3} width={wide - 4} height="3" />
                    {Array.from({ length: count }, (_, level) => (
                      <rect key={level} className="sp-ageing-rail-block" data-new={(newest && level === count - 1) || undefined} x={at} y={floor - (level + 1) * 11} width={wide - 4} height="9" rx="2" />
                    ))}
                  </g>
                );
              })}
              {done.map((item) => {
                const since = time - item.came - item.takes;
                if (since >= FALL) return null;
                // It lets go and falls, faster all the way, and folds down to the size of a block.
                const share = (since / FALL) ** 2;
                const from = rail + (item.number & 1) * LOW;
                const to = floor - ((counts[binOf(item)] ?? 0) + 1) * 11;
                const target = x(binOf(item) * BIN) + wide / 2;
                const start = Math.max(plot.left + 12, x(item.takes));
                // From the width of a slip to the width of a block.
                const half = 12 + (wide / 2 - 14) * share;
                return (
                  <g key={item.number} transform={`translate(${start + (target - start) * share} ${from + (to - from) * share})`}>
                    <g transform={`rotate(${Math.sin(share * Math.PI) * (hash(item.number, 5) - 0.5) * 44})`}>
                      <rect className="sp-ageing-rail-slip" x={-half} y="0" width={half * 2} height={44 - 35 * share} rx="2" />
                      {share < 0.8 && (
                        <text className="sp-ageing-rail-number" y={(44 - 35 * share) / 2} dy=".35em" textAnchor="middle">
                          {ticket(item.number)}
                        </text>
                      )}
                    </g>
                  </g>
                );
              })}
              <g className="sp-axis" textAnchor="middle">
                {[0, 6, 12, 18, 24].map((minute) => (
                  <text key={minute} x={Math.max(plot.left + 8, Math.min(plot.right - 22, x(minute)))} y={floor + 16}>
                    {minute === 24 ? '24 min' : minute}
                  </text>
                ))}
                <text x={(plot.left + plot.right) / 2} y={floor + 34}>
                  How long orders waited
                </text>
              </g>
            </>
          );
        }}
      </Chart>
    </>
  );
}
