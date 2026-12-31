import type { ComponentProps } from 'react';
import { AxisY, Chart } from '../kit/chart.tsx';
import { createRandom } from '../kit/random.ts';
import { formatNumber, linear, nice } from '../kit/scale.ts';
import { area, line, type Point } from '../kit/shape.ts';
import { Style, classes } from '../kit/style.tsx';

const css = `
.sp-fever-chart-rule{stroke:var(--sp-line);stroke-width:1}
.sp-fever-chart-band{fill:var(--sp-1);opacity:.16}
.sp-fever-chart-line{fill:none;stroke:var(--sp-ink);stroke-width:2;stroke-linejoin:round;stroke-linecap:round;stroke-dasharray:1;animation:sp-fever-chart-draw 1500ms linear both}
.sp-fever-chart-pencil{fill:none;stroke:var(--sp-bad);stroke-width:1.75;stroke-linecap:round;stroke-dasharray:1;animation:sp-fever-chart-draw 520ms cubic-bezier(.45,.05,.35,1) both}
.sp-fever-chart-note{animation:sp-fever-chart-note 420ms var(--sp-out) both}
.sp-chart .sp-fever-chart-note text{fill:var(--sp-bad-ink);font-size:13px;font-weight:700;font-style:italic}
.sp-fever-chart-key{display:flex;flex-wrap:wrap;gap:4px 16px;margin-bottom:4px;font-size:13px;color:var(--sp-quiet)}
.sp-fever-chart-key span{display:inline-flex;align-items:center;gap:6px}
.sp-fever-chart-key i{width:14px;height:2px;background:var(--sp-ink)}
.sp-fever-chart-key span+span i{height:11px;border-radius:2px;background:var(--sp-1);opacity:.3}
@keyframes sp-fever-chart-draw{from{stroke-dashoffset:1}to{stroke-dashoffset:0}}
@keyframes sp-fever-chart-note{from{opacity:0;translate:0 4px}}
@media (prefers-reduced-motion:reduce){.sp-fever-chart-line,.sp-fever-chart-pencil{animation:none}.sp-fever-chart-note{animation:none}}
@media (forced-colors:active){.sp-fever-chart-line,.sp-fever-chart-pencil{stroke:CanvasText}.sp-fever-chart-band{fill:GrayText}}
`;

export interface Week {
  /** The date the week starts, as it should be written. */
  name: string;
  /** This year. */
  value: number;
  /** The lowest and highest the same week has been in the years before. */
  low: number;
  high: number;
}

export interface FeverChartProps extends Omit<ComponentProps<'figure'>, 'children'> {
  /** What is measured, in words. */
  label: string;
  /** One entry per week, oldest first. */
  weeks: readonly Week[];
  /** What a value counts, such as “returns”. */
  unit: string;
}

const HEIGHT = 300;
/** Seconds the line takes to cross, as in the CSS. */
const DRAW = 1.5;

/** A ring as a hand draws it: a little uneven, and going round further than it began. */
function pencil(x: number, y: number, rx: number, ry: number, seed: number): string {
  const random = createRandom(seed);
  const start = 3.6 + random() * 0.8;
  const points = Array.from({ length: 28 }, (_, index): Point => {
    const turn = start + (index / 27) * Math.PI * 2.24;
    // It drifts outwards, so the two ends pass each other.
    const swell = 0.94 + (index / 27) * 0.14 + (random() - 0.5) * 0.06;
    return [x + Math.cos(turn) * rx * swell, y + Math.sin(turn) * ry * swell];
  });
  return line(points, 'straight');
}

/** This year's line across the band of what is normal. Only the stretches that leave the band are ringed in pencil and dated. */
export function FeverChart({ label, weeks, unit, className, ...props }: FeverChartProps) {
  const domain = nice([0, Math.max(1, ...weeks.flatMap((week) => [week.value, week.high]))], { count: 4, zero: true });
  const out = (week: Week): number => (week.value > week.high ? 1 : week.value < week.low ? -1 : 0);
  // Neighbouring weeks that left the band on the same side are one stretch.
  const stretches = weeks.reduce<{ side: number; from: number; to: number }[]>((found, week, index) => {
    const side = out(week);
    const last = found.at(-1);
    if (side && last && last.side === side && last.to === index - 1) last.to = index;
    else if (side) found.push({ side, from: index, to: index });
    return found;
  }, []);
  const places = (plot: { left: number; right: number; top: number; bottom: number }) => ({
    x: linear([0, Math.max(1, weeks.length - 1)], [plot.left + 6, plot.right - 14]),
    y: linear(domain, [plot.bottom, plot.top]),
  });
  const say = (index: number): string => {
    const week = weeks[index];
    if (!week) return '';
    const side = out(week);
    return `${formatNumber(week.value)} ${unit}, ${side > 0 ? 'above' : side < 0 ? 'below' : 'within'} the usual ${week.low} to ${week.high}`;
  };

  return (
    <>
      <Style name="fever-chart">{css}</Style>
      <Chart
        {...props}
        label={label}
        className={classes('sp-fever-chart', className)}
        height={HEIGHT}
        margin={{ top: 30, right: 2, bottom: 28, left: 32 }}
        initialWidth={320}
        table={{ columns: ['Week from', unit, 'Usual low', 'Usual high'], rows: weeks.map((week) => [week.name, week.value, week.low, week.high]) }}
        explore={(plot) => ({
          count: weeks.length,
          at: (index) => [places(plot).x(index), places(plot).y(weeks[index]?.value ?? 0)],
          text: (index) => `Week from ${weeks[index]?.name}: ${say(index)}`,
          tip: (index) => (
            <>
              <b>{weeks[index]?.name}</b>
              {say(index)}
            </>
          ),
        })}
        before={() => (
          <div className="sp-fever-chart-key">
            <span>
              <i />
              This year
            </span>
            <span>
              <i />
              Usual for the week
            </span>
          </div>
        )}
      >
        {(plot) => {
          const { x, y } = places(plot);
          const points = weeks.map((week, index): Point => [x(index), y(week.value)]);
          // How far along the drawn line each week lies, to time the pencil by it.
          const lengths = points.reduce<number[]>((sums, [px, py], index) => {
            const [bx, by] = points[index - 1] ?? [px, py];
            sums.push((sums.at(-1) ?? 0) + Math.hypot(px - bx, py - by));
            return sums;
          }, []);
          const whole = lengths.at(-1) || 1;
          return (
            <>
              {/* Ward paper is ruled finely, every week and every half step. */}
              {weeks.map((week, index) => (
                <line key={week.name} className="sp-fever-chart-rule" x1={x(index)} x2={x(index)} y1={plot.top} y2={plot.bottom} opacity=".6" />
              ))}
              {y.ticks(8).map((value) => (
                <line key={value} className="sp-fever-chart-rule" x1={plot.left} x2={plot.right} y1={y(value)} y2={y(value)} />
              ))}
              <AxisY plot={plot} base={y(0)} lines={false} ticks={y.ticks(4).map((value) => ({ at: y(value), label: formatNumber(value) }))} />
              <line className="sp-base" x1={plot.left} x2={plot.right} y1={plot.bottom} y2={plot.bottom} />
              <path className="sp-fever-chart-band" d={area(weeks.map((week, index): Point => [x(index), y(week.high)]), weeks.map((week, index): Point => [x(index), y(week.low)]))} />
              <g className="sp-axis" textAnchor="middle">
                {weeks.map((week, index) =>
                  index % Math.ceil(weeks.length / 4) ? null : (
                    <text key={week.name} x={Math.max(plot.left + 14, x(index))} y={plot.bottom + 18}>
                      {week.name}
                    </text>
                  ),
                )}
              </g>
              <path className="sp-fever-chart-line" pathLength="1" d={line(points)} />
              {stretches.map((stretch, index) => {
                const inside = points.slice(stretch.from, stretch.to + 1);
                const xs = inside.map(([px]) => px);
                const ys = inside.map(([, py]) => py);
                const cx = (Math.min(...xs) + Math.max(...xs)) / 2;
                const cy = (Math.min(...ys) + Math.max(...ys)) / 2;
                const rx = (Math.max(...xs) - Math.min(...xs)) / 2 + 13;
                const ry = (Math.max(...ys) - Math.min(...ys)) / 2 + 13;
                // The pencil comes when the line has passed, one ring after the other.
                const delay = ((lengths[stretch.to] ?? 0) / whole) * DRAW + 0.15 + index * 0.25;
                const noteY = stretch.side > 0 ? cy - ry - 7 : cy + ry + 16;
                return (
                  <g key={stretch.from}>
                    <path className="sp-fever-chart-pencil" pathLength="1" style={{ animationDelay: `${delay}s` }} d={pencil(cx, cy, rx, ry, stretch.from + 3)} />
                    <g className="sp-fever-chart-note" style={{ animationDelay: `${delay + 0.4}s` }}>
                      <text x={Math.max(plot.left + 22, Math.min(plot.right - 22, cx))} y={noteY} textAnchor="middle">
                        {weeks[stretch.from]?.name}
                      </text>
                    </g>
                  </g>
                );
              })}
              {plot.active !== null && <circle r="4.500" cx={points[plot.active]?.[0]} cy={points[plot.active]?.[1]} fill="var(--sp-ink)" stroke="var(--sp-card)" strokeWidth="2" />}
            </>
          );
        }}
      </Chart>
    </>
  );
}
