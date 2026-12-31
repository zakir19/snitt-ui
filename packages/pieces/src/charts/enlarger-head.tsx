'use client';

import { useId, useState, type ComponentProps, type KeyboardEvent, type PointerEvent } from 'react';
import { Chart, useTween, type Plot } from '../kit/chart.tsx';
import { scaleOf } from '../kit/pointer.ts';
import { formatNumber, linear, nice } from '../kit/scale.ts';
import { line } from '../kit/shape.ts';
import { Style, classes } from '../kit/style.tsx';

// lint-ok: physical - a strip of negatives and its handles are placed from the left, like the time on them
// The negative and its lamp keep their own colours in both modes, like the things they are.
const css = `
.sp-enlarger-head-film{fill:oklch(.27 .035 55)}
.sp-enlarger-head-hole{fill:var(--sp-paper)}
.sp-enlarger-head-exposed{fill:none;stroke:oklch(.84 .07 75);stroke-width:1.5;stroke-linejoin:round}
.sp-enlarger-head-window{fill:oklch(.8 .13 75 / .22);stroke:oklch(.86 .12 80);stroke-width:2}
.sp-enlarger-head-shade{fill:oklch(.1 0 0 / .45)}
.sp-enlarger-head-lamp{fill:var(--sp-ink)}
.sp-enlarger-head-rail{stroke:var(--sp-edge);stroke-width:4;stroke-linecap:round}
.sp-enlarger-head-ray{stroke:oklch(.72 .15 70 / .7);stroke-width:1}
.sp-enlarger-head-paper{fill:var(--sp-card);stroke:var(--sp-edge)}
.sp-enlarger-head-print{fill:none;stroke:var(--sp-ink);stroke-width:2.5;stroke-linejoin:round;stroke-linecap:round;transition:opacity 700ms var(--sp-out),stroke 700ms var(--sp-out)}
.sp-enlarger-head-print[data-exposing]{stroke:light-dark(oklch(.55 .13 55),oklch(.78 .12 70));transition:none}
.sp-chart .sp-enlarger-head-title{font-size:15px;font-weight:700}
.sp-chart .sp-enlarger-head-quiet{fill:var(--sp-quiet)}
.sp-enlarger-head-grab{position:absolute;touch-action:none;cursor:grab;border-radius:6px}
.sp-enlarger-head-grab:active{cursor:grabbing}
.sp-enlarger-head-edge{position:absolute;width:24px;margin-left:-12px;touch-action:none;cursor:ew-resize;border-radius:6px}
.sp-enlarger-head-edge::after{content:'';position:absolute;left:9px;top:50%;width:6px;height:24px;margin-top:-12px;border-radius:3px;background:oklch(.86 .12 80);box-shadow:0 0 0 1.5px oklch(.27 .035 55)}
@media (prefers-reduced-motion:reduce){.sp-enlarger-head-print{transition:none}}
@media (forced-colors:active){.sp-enlarger-head-edge::after{background:CanvasText}.sp-enlarger-head-window{stroke:CanvasText}}
`;

export interface EnlargerHeadProps extends Omit<ComponentProps<'figure'>, 'children'> {
  /** What the chart shows, in words. */
  label: string;
  /** One entry per step, oldest first. */
  data: readonly { name: string; value: number }[];
  /** What a value counts, such as “orders”. */
  unit: string;
  /** First and last step in the frame at the start. */
  frame?: readonly [number, number];
}

const LEAST = 6;
const STRIP = 60;
const PAPER = 196;
const HEIGHT = 368;

/** A negative strip with a frame on it, and a cone of light that throws the framed days large onto the paper. The tighter the frame, the higher the enlarger stands. */
export function EnlargerHead({ label, data, unit, frame, className, ...props }: EnlargerHeadProps) {
  const last = data.length - 1;
  const least = Math.min(LEAST, last);
  const [span, setSpan] = useState<readonly [number, number]>(() => frame ?? [Math.round(last * 0.3), Math.round(last * 0.55)]);
  const [drag, setDrag] = useState<{ x: number; y: number; span: readonly [number, number] } | null>(null);
  const light = useId();
  const [from = span[0], to = span[1]] = useTween(span, { bounce: 0, duration: 220 });
  const shown = data.slice(span[0], span[1] + 1);
  const top = nice([0, Math.max(1, ...shown.map((day) => day.value))], { count: 3, zero: true })[1];
  const [ceiling = top] = useTween([top]);
  const highest = Math.max(1, ...data.map((day) => day.value));
  const total = shown.reduce((sum, day) => sum + day.value, 0);
  const range = `${data[span[0]]?.name} to ${data[span[1]]?.name}`;

  /** Keeps a frame on the strip and no narrower than a week. */
  const put = (start: number, end: number): void => {
    const size = Math.max(least, Math.min(last, Math.round(end - start)));
    const first = Math.max(0, Math.min(last - size, Math.round(start)));
    setSpan((old) => (old[0] === first && old[1] === first + size ? old : [first, first + size]));
  };

  const places = (plot: Plot) => {
    const strip = linear([0, last], [14, plot.width - 14]);
    // Magnification is height: the narrower the frame, the further the head is from the paper.
    const raise = 1 - (to - from - least) / Math.max(1, last - least);
    const y = 92 - raise * 52;
    const day = linear([from, to], [44, plot.width - 16]);
    const value = linear([0, ceiling], [HEIGHT - 34, PAPER + 46]);
    return { strip, y, left: strip(from), right: strip(to), day, value };
  };

  const begin = (event: PointerEvent): void => {
    event.currentTarget.setPointerCapture(event.pointerId);
    setDrag({ x: event.clientX, y: event.clientY, span });
  };
  const end = (): void => setDrag(null);
  const pull = (event: PointerEvent<HTMLElement>, width: number, side: 'both' | 0 | 1): void => {
    if (!drag) return;
    const scale = scaleOf(event.currentTarget.parentElement);
    const steps = ((event.clientX - drag.x) / scale / Math.max(1, width - 28)) * last;
    const [start, stop] = drag.span;
    if (side === 0) return put(Math.min(start + steps, stop - least), stop);
    if (side === 1) return put(start, Math.max(stop + steps, start + least));
    // Sideways slides the negative's frame. Up raises the head, which tightens it around its middle.
    const size = Math.max(least, Math.min(last, stop - start + (event.clientY - drag.y) / scale / 2));
    const middle = (start + stop) / 2 + steps;
    put(middle - size / 2, middle + size / 2);
  };
  const keys = (event: KeyboardEvent, side: 'both' | 0 | 1): void => {
    const by = { ArrowLeft: -1, ArrowRight: 1, PageDown: -7, PageUp: 7 }[event.key];
    const raise = side === 'both' ? { ArrowUp: -4, ArrowDown: 4 }[event.key] : { ArrowUp: undefined }.ArrowUp;
    if (by === undefined && raise === undefined) return;
    event.preventDefault();
    const [start, stop] = span;
    if (raise !== undefined) return put(start - raise / 2, stop + raise / 2);
    if (side === 0) return put(Math.min(start + (by ?? 0), stop - least), stop);
    if (side === 1) return put(start, Math.max(stop + (by ?? 0), start + least));
    put(start + (by ?? 0), stop + (by ?? 0));
  };

  return (
    <>
      <Style name="enlarger-head">{css}</Style>
      <Chart
        {...props}
        label={label}
        className={classes('sp-enlarger-head', className)}
        height={HEIGHT}
        margin={{ top: PAPER + 46, right: 16, left: 44, bottom: 34 }}
        initialWidth={320}
        table={{ columns: ['Day', unit], rows: data.map((day) => [day.name, day.value]) }}
        explore={(plot) => {
          const { day, value } = places(plot);
          return {
            count: shown.length,
            at: (index) => [day(span[0] + index), value(shown[index]?.value ?? 0)],
            text: (index) => `${shown[index]?.name}: ${shown[index]?.value} ${unit}`,
            tip: (index) => (
              <>
                <b>{`${shown[index]?.value} ${unit}`}</b>
                {shown[index]?.name}
              </>
            ),
          };
        }}
        overlay={(plot) => {
          const { left, right, y } = places(plot);
          return (
            <>
              <div
                className="sp-enlarger-head-grab"
                style={{ left: left + 12, top: y, width: Math.max(0, right - left - 24), height: STRIP }}
                data-grab=""
                role="slider"
                tabIndex={0}
                aria-label="Frame on the negative: left and right to move, up and down to raise the enlarger"
                aria-valuemin={0}
                aria-valuemax={last}
                aria-valuenow={span[0]}
                aria-valuetext={`${range}: ${formatNumber(total)} ${unit}`}
                onPointerDown={begin}
                onPointerMove={(event) => pull(event, plot.width, 'both')}
                onPointerUp={end}
                onPointerCancel={end}
                onKeyDown={(event) => keys(event, 'both')}
              />
              {([0, 1] as const).map((side) => (
                <div
                  key={side}
                  className="sp-enlarger-head-edge"
                  style={{ left: side ? right : left, top: y, height: STRIP }}
                  role="slider"
                  tabIndex={0}
                  aria-label={side ? 'Last day in the frame' : 'First day in the frame'}
                  aria-valuemin={0}
                  aria-valuemax={last}
                  aria-valuenow={span[side]}
                  aria-valuetext={data[span[side]]?.name}
                  onPointerDown={begin}
                  onPointerMove={(event) => pull(event, plot.width, side)}
                  onPointerUp={end}
                  onPointerCancel={end}
                  onKeyDown={(event) => keys(event, side)}
                />
              ))}
            </>
          );
        }}
      >
        {(plot) => {
          const { strip, y, left, right, day, value } = places(plot);
          const holes = Math.floor((plot.width - 8) / 16);
          const foot = y + STRIP;
          const inside = data.map((entry, index) => [day(index), value(entry.value)] as const).slice(Math.max(0, Math.floor(from)), Math.ceil(to) + 1);
          return (
            <>
              <defs>
                <linearGradient id={light} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0" stopColor="oklch(.82 .15 75)" stopOpacity=".75" />
                  <stop offset="1" stopColor="oklch(.82 .15 75)" stopOpacity=".12" />
                </linearGradient>
                <clipPath id={`${light}p`}>
                  <rect x="44" y={PAPER} width={Math.max(0, plot.width - 60)} height={HEIGHT - PAPER} />
                </clipPath>
              </defs>
              {/* The column the head climbs. */}
              <path className="sp-enlarger-head-rail" d={`M${(left + right) / 2} 2V${y}`} />
              <path fill={`url(#${light})`} d={`M${left} ${foot}H${right}L${plot.width - 2} ${PAPER}H2Z`} />
              <path className="sp-enlarger-head-ray" d={`M${left} ${foot}L2 ${PAPER}M${right} ${foot}L${plot.width - 2} ${PAPER}`} />
              <rect className="sp-enlarger-head-film" y={y} width={plot.width} height={STRIP} rx="4" />
              {Array.from({ length: holes }, (_, index) => (
                <g key={index} className="sp-enlarger-head-hole">
                  <rect x={6 + index * 16} y={y + 4} width="7" height="6" rx="1.500" />
                  <rect x={6 + index * 16} y={foot - 10} width="7" height="6" rx="1.500" />
                </g>
              ))}
              <path className="sp-enlarger-head-exposed" d={line(data.map((entry, index) => [strip(index), foot - 15 - (entry.value / highest) * (STRIP - 30)]))} />
              <path className="sp-enlarger-head-shade" d={`M0 ${y + 13}H${left}V${foot - 13}H0ZM${right} ${y + 13}H${plot.width}V${foot - 13}H${right}Z`} />
              <rect className="sp-enlarger-head-window" x={left} y={y + 12} width={Math.max(0, right - left)} height={STRIP - 24} rx="2" />
              <path className="sp-enlarger-head-lamp" d={`M${(left + right) / 2 - 24} ${y - 3}l6 -18q18 -12 36 0l6 18z`} />
              <rect className="sp-enlarger-head-paper" x="0.500" y={PAPER} width={Math.max(0, plot.width - 1)} height={HEIGHT - PAPER - 1} rx="6" />
              <text className="sp-enlarger-head-title" x="14" y={PAPER + 24}>
                {range}
              </text>
              <g className="sp-axis">
                {[0, top / 2, top].map((tick) => (
                  <g key={tick}>
                    <line className={tick ? 'sp-grid' : 'sp-base'} x1="44" x2={plot.width - 16} y1={value(tick)} y2={value(tick)} />
                    <text x="36" y={value(tick)} dy=".35em" textAnchor="end">
                      {formatNumber(tick)}
                    </text>
                  </g>
                ))}
                <text x="44" y={HEIGHT - 14}>
                  {data[span[0]]?.name}
                </text>
                <text x={plot.width - 16} y={HEIGHT - 14} textAnchor="end">
                  {data[span[1]]?.name}
                </text>
                <text x={plot.width / 2 + 14} y={HEIGHT - 14} textAnchor="middle">
                  {`${unit} a day`}
                </text>
              </g>
              <g clipPath={`url(#${light}p)`}>
                <path className="sp-enlarger-head-print" data-exposing={drag ? '' : undefined} d={line(inside)} />
              </g>
              {plot.active !== null && <circle r="4.500" fill="var(--sp-ink)" cx={day(span[0] + plot.active)} cy={value(shown[plot.active]?.value ?? 0)} />}
            </>
          );
        }}
      </Chart>
    </>
  );
}
