'use client';

import { useRef, useState, type ComponentProps, type KeyboardEvent, type PointerEvent } from 'react';
import { Chart, useTween, type Plot } from '../kit/chart.tsx';
import { scaleOf } from '../kit/pointer.ts';
import { formatNumber, nice } from '../kit/scale.ts';
import { Style, classes } from '../kit/style.tsx';

// lint-ok: physical - a chart is always drawn left to right, so its sides are sides
const css = `
.sp-hose-reel-read{min-height:40px;font-size:13px;line-height:1.45;color:var(--sp-quiet);text-wrap:balance}
.sp-hose-reel .sp-hose-reel-name{font-size:13px;font-weight:550}
.sp-hose-reel .sp-hose-reel-value{font-size:13px;font-weight:700}
.sp-hose-reel .sp-hose-reel-count{font-size:12px;fill:var(--sp-quiet)}
.sp-hose-reel-bar{fill:var(--sp-1)}
.sp-hose-reel-rail{stroke:var(--sp-line);stroke-width:1;stroke-dasharray:2 4}
.sp-hose-reel-hose{fill:none;stroke:var(--sp-1);stroke-width:12;stroke-linejoin:round}
.sp-hose-reel-shine{fill:none;stroke:var(--sp-card);stroke-width:2;opacity:.4;translate:0 -2.5px}
.sp-hose-reel-coil{fill:none;stroke:var(--sp-1);stroke-width:4.200;stroke-linecap:round}
.sp-hose-reel-drum{fill:var(--sp-card);stroke:var(--sp-ink);stroke-width:3}
.sp-hose-reel-spoke{stroke:var(--sp-edge);stroke-width:3;stroke-linecap:round}
.sp-hose-reel-hub{fill:var(--sp-ink)}
.sp-hose-reel-leg{fill:none;stroke:var(--sp-ink);stroke-width:3;stroke-linecap:round}
.sp-hose-reel-nozzle{fill:var(--sp-ink);stroke:var(--sp-card);stroke-width:1.500;stroke-linejoin:round}
.sp-hose-reel-grip{position:absolute;width:52px;height:44px;margin:-22px 0 0 -18px;border-radius:12px;cursor:grab;touch-action:none}
.sp-hose-reel-grip:active{cursor:grabbing}
@media (forced-colors:active){.sp-hose-reel-bar{fill:CanvasText}.sp-hose-reel-hose,.sp-hose-reel-coil{stroke:Highlight}}
`;

export interface HoseReelProps extends Omit<ComponentProps<'figure'>, 'children' | 'ref'> {
  /** What the chart shows, in words. */
  label: string;
  /** One bar per entry. The largest is the one that goes on the reel. */
  data: readonly { name: string; value: number }[];
  /** What a value counts, such as “sold”. */
  unit: string;
}

const ROW = 40;
const LANE = 30;

/** A bar far too long for the chart is wound on a hose reel, one turn for each full width. Pull the nozzle to lay it out and count. */
export function HoseReel({ label, data, unit, className, ...props }: HoseReelProps) {
  const [open, setOpen] = useState(0);
  const pull = useRef<{ x: number; y: number; from: number; moved: boolean } | null>(null);
  const long = data.reduce((best, item) => (item.value > (best?.value ?? -1) ? item : best), data[0]);
  const rest = data.filter((item) => item !== long);
  const full = nice([0, Math.max(1, ...rest.map(({ value }) => value))], { count: 5, zero: true })[1];
  const total = long?.value ?? 0;
  const turns = Math.max(0, Math.ceil(total / full) - 1);
  const over = total - turns * full;
  const [shown = 0] = useTween([open], { bounce: 0, duration: 1100 });
  const laid = over + shown * (total - over);
  const lanes = shown * turns;
  // The reel grows with the turns it has to hold, and keeps clear of the rows above.
  const radius = 13 + turns * 5.5;
  const reelY = 24 + rest.length * ROW + 2 * radius + 16;
  const height = reelY + 26 + lanes * LANE;

  /** Where the hose is after `units`: lane by lane, with a half circle at each end. */
  const path = (plot: Plot, units: number) => {
    const width = plot.right - plot.left;
    const bend = LANE / 2;
    let left = units;
    let d = `M${plot.left} ${reelY}`;
    let end: [number, number, number] = [plot.left, reelY, 1];
    for (let lane = 0; lane <= turns; lane += 1) {
      const way = lane % 2 ? -1 : 1;
      const from = way > 0 ? plot.left : plot.right;
      const y = reelY + lane * LANE;
      const along = Math.min(1, left / full);
      const x = from + way * along * width;
      d += `H${x.toFixed(2)}`;
      end = [x, y, way];
      left -= full;
      if (left <= 1e-6) break;
      // The bend is a joint and counts for nothing, so each lane is exactly one full width.
      d += `A${bend} ${bend} 0 0 ${way > 0 ? 1 : 0} ${x.toFixed(2)} ${y + LANE}`;
    }
    return { d, end };
  };

  const down = (event: PointerEvent<HTMLButtonElement>): void => {
    event.currentTarget.setPointerCapture(event.pointerId);
    pull.current = { x: event.clientX, y: event.clientY, from: open, moved: false };
  };
  const move = (event: PointerEvent<HTMLButtonElement>): void => {
    const at = pull.current;
    if (!at) return;
    const by = (event.clientX - at.x + (event.clientY - at.y)) / scaleOf(event.currentTarget.parentElement);
    if (Math.abs(by) > 4) at.moved = true;
    if (at.moved) setOpen(Math.max(0, Math.min(1, at.from + by / 180)));
  };
  const up = (): void => {
    const at = pull.current;
    pull.current = null;
    if (at && !at.moved) setOpen(open > 0.5 ? 0 : 1);
  };
  const key = (event: KeyboardEvent): void => {
    const to = { ArrowRight: open + 1 / (turns || 1), ArrowDown: open + 1 / (turns || 1), ArrowLeft: open - 1 / (turns || 1), ArrowUp: open - 1 / (turns || 1), Home: 0, End: 1, Enter: open > 0.5 ? 0 : 1, ' ': open > 0.5 ? 0 : 1 }[event.key];
    if (to === undefined) return;
    event.preventDefault();
    setOpen(Math.max(0, Math.min(1, to)));
  };

  const coilTurns = Math.max(0, (total - laid) / full);
  const reading = `${formatNumber(total)} ${unit}: ${turns} full ${turns === 1 ? 'width' : 'widths'} of ${formatNumber(full)} and ${formatNumber(over)} more.`;

  return (
    <>
      <Style name="hose-reel">{css}</Style>
      <Chart
        {...props}
        label={label}
        className={classes('sp-hose-reel', className)}
        height={Math.round(height)}
        margin={{ left: 100, right: 26 }}
        table={{ columns: ['Name', unit], rows: data.map(({ name, value }) => [name, formatNumber(value)]) }}
        before={() => (
          <p className="sp-hose-reel-read">{open > 0.5 ? reading : `${long?.name} is too long for this chart, so it is wound up. Pull the nozzle to lay it out.`}</p>
        )}
        overlay={(plot) => {
          const [x, y] = path(plot, laid).end;
          return (
            <button
              type="button"
              className="sp-hose-reel-grip"
              role="slider"
              aria-label={`Unreel ${long?.name}`}
              aria-valuemin={0}
              aria-valuemax={total}
              aria-valuenow={Math.round(over + open * (total - over))}
              aria-valuetext={reading}
              style={{ left: x, top: y }}
              onPointerDown={down}
              onPointerMove={move}
              onPointerUp={up}
              onPointerCancel={() => (pull.current = null)}
              onKeyDown={key}
              onClick={(event) => event.preventDefault()}
            />
          );
        }}
      >
        {(plot) => {
          const width = plot.right - plot.left;
          const x = (value: number): number => plot.left + (value / full) * width;
          const hose = path(plot, laid);
          const [endX, endY, way] = hose.end;
          const centre = reelY - radius - 2;
          const wound = 9 + coilTurns * 5.5;
          const steps = Math.max(1, Math.ceil(coilTurns * 40));
          const coil = Array.from({ length: steps + 1 }, (_, index) => {
            const t = (index / steps) * coilTurns;
            // Ends at the bottom of the drum, where the hose leaves it.
            const angle = Math.PI / 2 - (coilTurns - t) * 2 * Math.PI;
            const r = 9 + t * 5.5;
            return `${index ? 'L' : 'M'}${(plot.left + Math.cos(angle) * r).toFixed(2)} ${(centre + (radius - wound) + Math.sin(angle) * r).toFixed(2)}`;
          }).join('');
          return (
            <>
              <g className="sp-axis" textAnchor="middle">
                {[0, 0.5, 1].map((share) => (
                  <g key={share}>
                    <line className="sp-grid" x1={x(full * share)} x2={x(full * share)} y1={16} y2={24 + rest.length * ROW} />
                    <text x={x(full * share)} y={11}>
                      {formatNumber(full * share)}
                    </text>
                  </g>
                ))}
              </g>
              {rest.map(({ name, value }, index) => (
                <g key={name} transform={`translate(0 ${24 + index * ROW})`}>
                  <text className="sp-hose-reel-name" x={0} y={18}>
                    {name}
                  </text>
                  <text className="sp-hose-reel-count" x={0} y={33}>
                    {formatNumber(value)}
                  </text>
                  <rect className="sp-hose-reel-bar" x={plot.left} y={14} width={x(value) - plot.left} height={12} rx={2} />
                </g>
              ))}
              <text className="sp-hose-reel-name" x={plot.left + radius + 14} y={reelY - 34}>
                {long?.name}
              </text>
              <text className="sp-hose-reel-value" x={plot.left + radius + 14} y={reelY - 17}>
                {formatNumber(total)}
              </text>
              {Array.from({ length: Math.ceil(lanes) + 1 }, (_, lane) => (
                <line key={lane} className="sp-hose-reel-rail" x1={x(full)} x2={x(full)} y1={reelY + lane * LANE - 9} y2={reelY + lane * LANE + 9} />
              ))}
              <path className="sp-hose-reel-leg" d={`M${plot.left - radius * 0.7} ${reelY + 9}L${plot.left} ${centre}L${plot.left + radius * 0.7} ${reelY + 9}`} />
              <circle className="sp-hose-reel-drum" cx={plot.left} cy={centre} r={radius + 3} />
              <g style={{ rotate: `${(shown * turns * -360).toFixed(2)}deg`, transformOrigin: `${plot.left}px ${centre}px` }}>
                {[0, 1, 2].map((spoke) => {
                  const angle = (spoke * Math.PI) / 3;
                  const dx = Number((Math.cos(angle) * radius).toFixed(2));
                  const dy = Number((Math.sin(angle) * radius).toFixed(2));
                  return <line key={spoke} className="sp-hose-reel-spoke" x1={plot.left - dx} x2={plot.left + dx} y1={centre - dy} y2={centre + dy} />;
                })}
              </g>
              {coilTurns > 0.02 && <path className="sp-hose-reel-coil" d={coil} />}
              <circle className="sp-hose-reel-hub" cx={plot.left} cy={centre} r={5} />
              <path className="sp-hose-reel-hose" d={hose.d} />
              <path className="sp-hose-reel-shine" d={hose.d} />
              {Array.from({ length: Math.floor(lanes + 0.02) }, (_, lane) => (
                <text key={lane} className="sp-hose-reel-count" x={lane % 2 ? x(full) - 8 : plot.left + 8} y={reelY + lane * LANE + 19} textAnchor={lane % 2 ? 'end' : 'start'}>
                  {formatNumber((lane + 1) * full)}
                </text>
              ))}
              <g transform={`translate(${endX.toFixed(2)} ${endY.toFixed(2)}) scale(${way} 1)`}>
                <path className="sp-hose-reel-nozzle" d="M-3-9H5V-6L20-3V3L5 6V9H-3Z" />
              </g>
            </>
          );
        }}
      </Chart>
    </>
  );
}
