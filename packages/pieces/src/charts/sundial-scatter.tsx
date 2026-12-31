'use client';

import { useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import { AxisX, AxisY, Chart, useTween, type ChartProps, type Plot } from '../kit/chart.tsx';
import { spotOn } from '../kit/pointer.ts';
import { extent, formatNumber, linear, nice } from '../kit/scale.ts';
import { Style, classes } from '../kit/style.tsx';

// lint-ok: physical - the sun moves in two directions over a chart that is always drawn left to right
const css = `
.sp-sundial-scatter{position:relative;width:100%;direction:ltr}
.sp-sundial-scatter-slab{fill:var(--sp-soft)}
.sp-sundial-scatter-shade{fill:light-dark(oklch(.3 .04 260/.3),oklch(0 0 0/.62))}
.sp-sundial-scatter-stem{stroke:var(--sp-ink);stroke-width:2;stroke-linecap:round}
.sp-sundial-scatter-head{fill:var(--sp-1);stroke:var(--sp-card);stroke-width:2}
.sp-sundial-scatter-head[data-active]{stroke:var(--sp-ink);stroke-width:2.5}
.sp-sundial-scatter-foot{fill:var(--sp-ink)}
.sp-sundial-scatter-sun{position:absolute;z-index:2;width:44px;height:44px;margin:-22px;border-radius:50%;cursor:grab;touch-action:none;display:grid;place-items:center}
.sp-sundial-scatter-sun:active{cursor:grabbing}
.sp-sundial-scatter-disc{fill:var(--sp-2);stroke:var(--sp-ink);stroke-width:2;transform-box:fill-box;transform-origin:center;transition:scale var(--sp-press)}
.sp-sundial-scatter-glow{fill:var(--sp-2);opacity:.16}
.sp-sundial-scatter:has(.sp-sundial-scatter-sun:active) .sp-sundial-scatter-disc{scale:1.2}
@media (prefers-reduced-motion:reduce){.sp-sundial-scatter-disc{transition:none}}
@media (forced-colors:active){.sp-sundial-scatter-shade{fill:GrayText}.sp-sundial-scatter-disc{fill:CanvasText}}
`;

export interface SundialScatterProps extends Omit<ChartProps, 'table' | 'children' | 'explore' | 'before' | 'margin'> {
  /** One pin per entry: where it stands (`x`, `y`) and what its shadow measures (`size`). */
  data: readonly { name: string; x: number; y: number; size: number }[];
  /** Names of the three numbers, such as price, rating and stock. */
  names: readonly [x: string, y: string, size: string];
}

const MARGIN = { left: 36, right: 12, top: 12, bottom: 82 };
/** The longest shadow, with the sun at the horizon end of its path. */
const LONGEST = 72;

/** A scatter of standing pins. Each one's shadow is a third number, and you drag the sun to swing and stretch them all at once. */
export function SundialScatter({ data, names, className, height = 320, ...props }: SundialScatterProps) {
  // Where the sun is, seen from the middle: a direction and how far down it is, as one arrow of length .15 to 1.
  const [sun, setSun] = useState({ x: -0.66, y: -0.66 });
  const [sx = 0, sy = 0] = useTween([sun.x, sun.y], { bounce: 0.18, duration: 420 });
  const holding = useRef(false);
  const root = useRef<HTMLDivElement>(null);
  const most = Math.max(1, ...data.map(({ size }) => size));
  const keyed = nice([0, most / 2], { count: 1 })[1];
  const low = Math.hypot(sx, sy);

  const aim = (x: number, y: number): void => {
    const far = Math.hypot(x, y) || 1;
    const kept = Math.max(0.15, Math.min(1, far));
    setSun({ x: (x / far) * kept, y: (y / far) * kept });
  };
  const follow = (event: PointerEvent): void => {
    if (!holding.current || !root.current) return;
    const { x, y } = spotOn(root.current, event);
    const wide = root.current.offsetWidth - MARGIN.left - MARGIN.right;
    const tall = height - MARGIN.top - MARGIN.bottom;
    aim((x - MARGIN.left - wide / 2) / (wide * 0.47), (y - MARGIN.top - tall / 2) / (tall * 0.47));
  };
  const steer = (event: KeyboardEvent): void => {
    const angle = Math.atan2(sun.y, sun.x);
    const far = Math.hypot(sun.x, sun.y);
    const next = { ArrowLeft: [angle - 0.26, far], ArrowRight: [angle + 0.26, far], ArrowUp: [angle, far - 0.12], ArrowDown: [angle, far + 0.12] }[event.key];
    if (!next) return;
    event.preventDefault();
    const [a = 0, d = 0] = next;
    const kept = Math.max(0.15, Math.min(1, d));
    setSun({ x: Math.cos(a) * kept, y: Math.sin(a) * kept });
  };

  const across = nice(extent(data.map(({ x }) => x)), { count: 4 });
  const up = nice(extent(data.map(({ y }) => y)), { count: 4 });
  const scales = (plot: Plot) => ({ x: linear(across, [plot.left + 14, plot.right - 14]), y: linear(up, [plot.bottom - 34, plot.top + 14]) });

  const sunAt = (plot: Plot): [number, number] => [plot.left + (plot.right - plot.left) * (0.5 + sx * 0.47), plot.top + (plot.bottom - plot.top) * (0.5 + sy * 0.47)];

  /** A pin's shadow on the floor: thin at the foot, a round head at the end. */
  const shadow = (x: number, y: number, size: number) => {
    const length = (size / most) * LONGEST * low;
    const dx = (-sx / (low || 1)) * length;
    const dy = (-sy / (low || 1)) * length;
    const nx = -dy / (length || 1);
    const ny = dx / (length || 1);
    return (
      <>
        <path className="sp-sundial-scatter-shade" d={`M${x + nx * 2} ${y + ny * 2}L${x + dx + nx * 3.5} ${y + dy + ny * 3.5}A5.5 5.5 0 1 0 ${x + dx - nx * 3.5} ${y + dy - ny * 3.5}L${x - nx * 2} ${y - ny * 2}Z`} />
      </>
    );
  };

  return (
    <>
      <Style name="sundial-scatter">{css}</Style>
      <div ref={root} className={classes('sp sp-sundial-scatter', className)}>
        <Chart
          {...props}
          height={height}
          margin={MARGIN}
          table={{ columns: ['Name', ...names], rows: data.map(({ name, x, y, size }) => [name, formatNumber(x), formatNumber(y), formatNumber(size)]) }}
          explore={(plot) => {
            const { x, y } = scales(plot);
            return {
              count: data.length,
              at: (index) => [x(data[index]?.x ?? 0), y(data[index]?.y ?? 0)],
              find: (px, py) => {
                const away = data.map((point) => Math.hypot(x(point.x) - px, y(point.y) - py));
                const near = away.indexOf(Math.min(...away));
                return (away[near] ?? 99) < 32 ? near : null;
              },
              text: (index) => `${data[index]?.name}: ${names[0]} ${formatNumber(data[index]?.x ?? 0)}, ${names[1]} ${formatNumber(data[index]?.y ?? 0)}, ${names[2]} ${formatNumber(data[index]?.size ?? 0)}`,
              tip: (index) => (
                <>
                  <b>{data[index]?.name}</b>
                  {`${formatNumber(data[index]?.size ?? 0)} ${names[2].toLowerCase()}`}
                </>
              ),
            };
          }}
        >
          {(plot) => {
            const { x, y } = scales(plot);
            return (
              <>
                <rect className="sp-sundial-scatter-slab" x={plot.left} y={plot.top} width={plot.right - plot.left} height={plot.bottom - plot.top} rx="12" />
                <AxisY plot={plot} lines={false} ticks={y.ticks(4).map((value) => ({ at: y(value), label: formatNumber(value) }))} />
                <AxisX plot={plot} ticks={x.ticks(4).map((value) => ({ at: x(value), label: formatNumber(value) }))} />
                <clipPath id={`sp-sundial-scatter-${plot.width}`}>
                  <rect x={plot.left} y={plot.top} width={plot.right - plot.left} height={plot.bottom - plot.top} rx="12" />
                </clipPath>
                <g clipPath={`url(#sp-sundial-scatter-${plot.width})`}>
                  {/* The sun is drawn under the pins, so it can pass over any of them without hiding it. */}
                  {[34, 23].map((r) => (
                    <circle key={r} className="sp-sundial-scatter-glow" cx={sunAt(plot)[0]} cy={sunAt(plot)[1]} r={r} />
                  ))}
                  <circle className="sp-sundial-scatter-disc" cx={sunAt(plot)[0]} cy={sunAt(plot)[1]} r="13" />
                  {data.map((point) => (
                    <g key={point.name}>{shadow(x(point.x), y(point.y) + 11, point.size)}</g>
                  ))}
                </g>
                {data.map((point, index) => (
                  <g key={point.name}>
                    <line className="sp-sundial-scatter-stem" x1={x(point.x)} x2={x(point.x)} y1={y(point.y)} y2={y(point.y) + 11} />
                    <circle className="sp-sundial-scatter-foot" cx={x(point.x)} cy={y(point.y) + 11} r="1.5" />
                    <circle className="sp-sundial-scatter-head" data-active={plot.active === index || undefined} cx={x(point.x)} cy={y(point.y)} r={plot.active === index ? 8 : 6.5} />
                  </g>
                ))}
                <g className="sp-axis">
                  <text x={plot.right} y={plot.bottom + 34} textAnchor="end">{`${names[0]} →`}</text>
                  <text x={plot.left - 30} y={plot.bottom + 34}>{`↑ ${names[1]}`}</text>
                </g>
                {/* The key is a shadow too, so it stretches with the others and stays true. */}
                <path className="sp-sundial-scatter-shade" d={`M${plot.left} ${height - 14}h${(keyed / most) * LONGEST * low}a5.5 5.5 0 1 1 0 4H${plot.left}Z`} />
                <circle className="sp-sundial-scatter-head" cx={plot.left} cy={height - 12} r="5" />
                <text x={plot.left + (keyed / most) * LONGEST * low + 14} y={height - 8}>{`= ${formatNumber(keyed)} ${names[2].toLowerCase()}`}</text>
              </>
            );
          }}
        </Chart>
        <button
          type="button"
          data-grab=""
          className="sp-sundial-scatter-sun"
          aria-label="Sun. Left and right arrows turn it, up and down raise and lower it"
          style={{
            left: `calc(${MARGIN.left}px + (100% - ${MARGIN.left + MARGIN.right}px) * ${(0.5 + sx * 0.47).toFixed(4)})`,
            top: MARGIN.top + (height - MARGIN.top - MARGIN.bottom) * (0.5 + sy * 0.47),
          }}
          onPointerDown={(event) => {
            holding.current = true;
            event.currentTarget.setPointerCapture(event.pointerId);
          }}
          onPointerMove={follow}
          onPointerUp={() => (holding.current = false)}
          onPointerCancel={() => (holding.current = false)}
          onKeyDown={steer}
        />
      </div>
    </>
  );
}
