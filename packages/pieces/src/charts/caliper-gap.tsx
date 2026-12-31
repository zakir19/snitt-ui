'use client';

import { useState, type ComponentProps, type KeyboardEvent, type PointerEvent } from 'react';
import { Chart, useTween, type Plot } from '../kit/chart.tsx';
import { spotOn } from '../kit/pointer.ts';
import { formatNumber, linear, nice } from '../kit/scale.ts';
import { Style, classes } from '../kit/style.tsx';

// lint-ok: physical - a chart is always drawn left to right, so its sides are sides
const css = `
.sp-caliper-gap-read{display:flex;flex-wrap:wrap;align-items:baseline;gap:0 10px;min-height:62px;align-content:start}
.sp-caliper-gap-read b{font-size:30px;font-weight:700;letter-spacing:-.02em;line-height:1.15}
.sp-caliper-gap-read span{font-size:13px;line-height:1.45;color:var(--sp-quiet);flex:1 1 180px}
.sp-caliper-gap .sp-caliper-gap-name{font-size:13px;font-weight:550}
.sp-caliper-gap .sp-caliper-gap-amount{fill:var(--sp-quiet)}
.sp-caliper-gap-bar{fill:var(--sp-line);transition:fill 180ms}
.sp-caliper-gap-bar[data-held]{fill:var(--sp-1)}
.sp-caliper-gap-beam{fill:var(--sp-soft);stroke:var(--sp-ink);stroke-width:1.5}
.sp-caliper-gap-tick{stroke:var(--sp-ink);stroke-width:1;shape-rendering:crispEdges}
.sp-caliper-gap .sp-caliper-gap-number{font-size:12px;fill:var(--sp-quiet)}
.sp-caliper-gap-span{fill:var(--sp-tone);opacity:.1}
.sp-caliper-gap-dim{fill:none;stroke:var(--sp-ink);stroke-width:1.2}
.sp-caliper-gap .sp-caliper-gap-size{font-size:13px;font-weight:700;paint-order:stroke;stroke:var(--sp-soft);stroke-width:8px}
.sp-caliper-gap-steel{fill:var(--sp-card);stroke:var(--sp-ink);stroke-width:1.5;stroke-linejoin:round}
.sp-caliper-gap-blade{transition:translate var(--sp-press)}
.sp-caliper-gap-jaw[data-open] .sp-caliper-gap-blade{translate:calc(var(--out)*9px) 0;transition-duration:120ms}
.sp-caliper-gap-face{stroke:var(--sp-tone);stroke-width:3;stroke-linecap:round}
.sp-caliper-gap-knurl{stroke:var(--sp-ink);stroke-width:1.2}
.sp-caliper-gap-hit{position:absolute;inset:0;cursor:ew-resize;touch-action:pan-y}
.sp-caliper-gap-grip{position:absolute;top:0;width:36px;height:48px;margin-left:-18px;border-radius:8px;cursor:grab;touch-action:none}
.sp-caliper-gap-grip:active{cursor:grabbing}
@media (prefers-reduced-motion:reduce){.sp-caliper-gap-bar,.sp-caliper-gap-blade{transition:none}}
@media (forced-colors:active){.sp-caliper-gap-bar{fill:GrayText}.sp-caliper-gap-bar[data-held]{fill:Highlight}.sp-caliper-gap-span{opacity:0}}
`;

export interface CaliperGapProps extends Omit<ComponentProps<'figure'>, 'children' | 'ref'> {
  /** What the chart shows, in words. */
  label: string;
  /** One bar per entry. */
  data: readonly { name: string; value: number }[];
  /** What a value counts, such as “sold”. */
  unit: string;
}

const ROW = 46;
const BEAM = 24;
const FIRST = BEAM + 44;

/** Bars under a caliper. Drag a jaw and let go: it snaps shut on the end of a bar, and the scale between the jaws reads the difference. */
export function CaliperGap({ label, data, unit, className, ...props }: CaliperGapProps) {
  const [picked, setPicked] = useState<readonly [number, number]>([Math.min(1, data.length - 1), 0]);
  const [held, setHeld] = useState<{ jaw: 0 | 1; value: number } | null>(null);
  const domain = nice([0, Math.max(1, ...data.map(({ value }) => value))], { count: 4, zero: true });
  const valueOf = (jaw: 0 | 1): number => (held?.jaw === jaw ? held.value : (data[picked[jaw]]?.value ?? 0));
  const shown = useTween([valueOf(0), valueOf(1)], 'press');
  const [a = 0, b = 0] = shown;
  const gap = Math.abs(Math.round(valueOf(0) - valueOf(1)));
  const [more, less] = [...picked].sort((one, two) => (data[two]?.value ?? 0) - (data[one]?.value ?? 0)).map((index) => data[index]);
  const byValue = data.map((_, index) => index).sort((one, two) => (data[one]?.value ?? 0) - (data[two]?.value ?? 0));

  const put = (jaw: 0 | 1, index: number): void => setPicked(jaw === 0 ? [index, picked[1]] : [picked[0], index]);
  const nearest = (value: number): number => data.reduce((best, item, index) => (Math.abs(item.value - value) < Math.abs((data[best]?.value ?? 0) - value) ? index : best), 0);
  const scale = (plot: Plot) => linear(domain, [plot.left, plot.right]);

  const where = (event: PointerEvent<HTMLElement>, plot: Plot) => {
    const { x, y } = spotOn(event.currentTarget.closest('.sp-chart-plot')!, event);
    return { value: Math.max(0, Math.min(domain[1], scale(plot).invert(x))), y };
  };
  const grab = (event: PointerEvent<HTMLElement>, plot: Plot, chosen?: 0 | 1): void => {
    const { value, y } = where(event, plot);
    const jaw = chosen ?? (Math.abs(value - valueOf(0)) <= Math.abs(value - valueOf(1)) ? 0 : 1);
    // A press on a row means that bar.
    const row = Math.floor((y - FIRST) / ROW);
    if (chosen === undefined && row >= 0 && row < data.length) return put(jaw, row);
    event.currentTarget.setPointerCapture(event.pointerId);
    setHeld({ jaw, value });
  };
  const drag = (event: PointerEvent<HTMLElement>, plot: Plot): void => {
    if (held) setHeld({ jaw: held.jaw, value: where(event, plot).value });
  };
  const drop = (): void => {
    if (!held) return;
    put(held.jaw, nearest(held.value));
    setHeld(null);
  };
  const step = (event: KeyboardEvent, jaw: 0 | 1): void => {
    const at = byValue.indexOf(picked[jaw]);
    const to = { ArrowRight: at + 1, ArrowUp: at + 1, ArrowLeft: at - 1, ArrowDown: at - 1, Home: 0, End: byValue.length - 1 }[event.key];
    if (to === undefined) return;
    event.preventDefault();
    put(jaw, byValue[Math.max(0, Math.min(byValue.length - 1, to))] ?? 0);
  };

  return (
    <>
      <Style name="caliper-gap">{css}</Style>
      <Chart
        {...props}
        label={label}
        className={classes('sp-caliper-gap', className)}
        height={FIRST + ROW * data.length}
        margin={{ left: 104, right: 14 }}
        table={{ columns: ['Name', unit], rows: data.map(({ name, value }) => [name, formatNumber(value)]) }}
        before={() => (
          <p className="sp-caliper-gap-read" role="status">
            <b>{`${formatNumber(gap)} apart`}</b>
            <span>{`${more?.name} ${formatNumber(more?.value ?? 0)}, ${less?.name} ${formatNumber(less?.value ?? 0)} ${unit}`}</span>
          </p>
        )}
        overlay={(plot) => (
          <>
            <div className="sp-caliper-gap-hit" onPointerDown={(event) => grab(event, plot)} onPointerMove={(event) => drag(event, plot)} onPointerUp={drop} onPointerCancel={drop} />
            {([0, 1] as const).map((jaw) => (
              <div
                key={jaw}
                className="sp-caliper-gap-grip"
                role="slider"
                tabIndex={0}
                aria-label={jaw === 0 ? 'First jaw' : 'Second jaw'}
                aria-valuemin={0}
                aria-valuemax={data.length - 1}
                aria-valuenow={byValue.indexOf(picked[jaw])}
                aria-valuetext={`${data[picked[jaw]]?.name}, ${formatNumber(data[picked[jaw]]?.value ?? 0)} ${unit}`}
                style={{ left: scale(plot)(shown[jaw] ?? 0) + ((shown[jaw] ?? 0) > (shown[1 - jaw] ?? 0) ? 9 : -9) }}
                onKeyDown={(event) => step(event, jaw)}
                onPointerDown={(event) => grab(event, plot, jaw)}
                onPointerMove={(event) => drag(event, plot)}
                onPointerUp={drop}
                onPointerCancel={drop}
              />
            ))}
          </>
        )}
      >
        {(plot) => {
          const x = scale(plot);
          const [low, high] = a <= b ? [a, b] : [b, a];
          /** Which way a jaw points away from the other one. */
          const sideOf = (value: number, jaw: number): number => (value > (shown[1 - jaw] ?? 0) || (value === shown[1 - jaw] && jaw === 1) ? 1 : -1);
          return (
            <>
              <rect className="sp-caliper-gap-span" x={x(low)} y={BEAM + 22} width={x(high) - x(low)} height={plot.height - BEAM - 22} />
              {/* The long shanks pass under the bars, so no bar is ever cut in two. */}
              {shown.map((value, jaw) => {
                const out = sideOf(value, jaw);
                const bottom = FIRST + ROW * (picked[jaw as 0 | 1] ?? 0) + 33;
                return (
                  <g key={jaw} className="sp-caliper-gap-jaw" data-open={held?.jaw === jaw || undefined} style={{ ['--out' as string]: out }} transform={`translate(${x(value).toFixed(2)} 0)`}>
                    <g className="sp-caliper-gap-blade">
                      <path className="sp-caliper-gap-steel" d={`M0 ${BEAM + 20}H${18 * out}V${BEAM + 34}L${9 * out} ${BEAM + 46}V${bottom - 12}L${2 * out} ${bottom}H0Z`} />
                    </g>
                  </g>
                );
              })}
              {data.map(({ name, value }, index) => (
                <g key={name} transform={`translate(0 ${FIRST + ROW * index})`}>
                  <text className="sp-caliper-gap-name" x={0} y={15}>
                    {name}
                  </text>
                  <text className="sp-caliper-gap-amount" x={0} y={31}>
                    {formatNumber(value)}
                  </text>
                  <rect className="sp-caliper-gap-bar" data-held={picked.includes(index) || undefined} x={plot.left} y={9} width={Math.max(0, x(value) - plot.left)} height={20} rx={2} />
                </g>
              ))}
              <rect className="sp-caliper-gap-beam" x={plot.left - 14} y={BEAM - 4} width={plot.right - plot.left + 26} height={28} rx={3} />
              {Array.from({ length: 21 }, (_, index) => {
                const at = Math.round(x((domain[1] * index) / 20)) + 0.5;
                return <line key={index} className="sp-caliper-gap-tick" x1={at} x2={at} y1={BEAM + 24} y2={BEAM + (index % 5 ? 19 : 15)} />;
              })}
              {x.ticks(4).map((value) => (
                <text key={value} className="sp-caliper-gap-number" x={x(value)} y={12} textAnchor="middle">
                  {formatNumber(value)}
                </text>
              ))}
              {/* A dimension line, as on a drawing. */}
              {x(high) - x(low) > 34 && (
                <>
                  <path className="sp-caliper-gap-dim" d={`M${x(low) + 2} ${BEAM + 7}H${x(high) - 2}m-6 -4l6 4l-6 4M${x(low) + 8} ${BEAM + 3}l-6 4l6 4`} />
                  <text className="sp-caliper-gap-size" x={(x(low) + x(high)) / 2} y={BEAM + 11} textAnchor="middle">
                    {formatNumber(Math.round(high - low))}
                  </text>
                </>
              )}
              {shown.map((value, jaw) => {
                const out = sideOf(value, jaw);
                const bottom = FIRST + ROW * (picked[jaw as 0 | 1] ?? 0) + 33;
                const at = x(value);
                return (
                  <g key={jaw} className="sp-caliper-gap-jaw" data-open={held?.jaw === jaw || undefined} style={{ ['--out' as string]: out }} transform={`translate(${at.toFixed(2)} 0)`}>
                    <g className="sp-caliper-gap-blade">
                      {/* The flat face that touches the bar. */}
                      <line className="sp-caliper-gap-face" x1={0} x2={0} y1={bottom - 26} y2={bottom - 3} />
                      <rect className="sp-caliper-gap-steel" x={out > 0 ? 0 : -18} y={BEAM - 8} width={18} height={40} rx={3} />
                      {[0, 1, 2, 3].map((line) => (
                        <line key={line} className="sp-caliper-gap-knurl" x1={out * (5 + line * 3)} x2={out * (5 + line * 3)} y1={BEAM - 3} y2={BEAM + 9} />
                      ))}
                      {/* The vernier: ten lines that are each a tenth short of the ones on the beam. */}
                      {Array.from({ length: 6 }, (_, line) => {
                        const off = out * line * Math.min(3.4, (x(domain[1] / 20) - plot.left) * 0.18);
                        return <line key={line} className="sp-caliper-gap-tick" x1={off} x2={off} y1={BEAM + 24} y2={BEAM + (line % 5 ? 28 : 30)} />;
                      })}
                    </g>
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
