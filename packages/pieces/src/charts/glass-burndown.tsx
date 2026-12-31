import { type ComponentProps } from 'react';
import { vars } from '../kit/split.tsx';
import { Style, classes } from '../kit/style.tsx';

// lint-ok: physical - a picture of an hourglass with its labels on one side
const css = `
.sp-glass-burndown{--day:420ms;display:grid;justify-items:center;gap:6px;width:100%;color:var(--sp-ink);font-variant-numeric:tabular-nums}
.sp-glass-burndown-note{font-size:13px;line-height:1.4;color:var(--sp-quiet);text-align:center}
.sp-glass-burndown-note b{display:block;font-size:26px;line-height:1.2;font-weight:750;letter-spacing:-.02em;color:var(--sp-ink)}
.sp-glass-burndown svg{width:min(100%,320px);height:auto;overflow:visible;direction:ltr}
.sp-glass-burndown text{fill:var(--sp-ink);font-size:13px}
.sp-glass-burndown-glass{fill:none;stroke:var(--sp-edge);stroke-width:2.5;stroke-linejoin:round}
.sp-glass-burndown-cap{fill:var(--sp-ink)}
.sp-glass-burndown-shine{fill:none;stroke:var(--sp-edge);stroke-width:2;stroke-linecap:round;opacity:.45}
.sp-glass-burndown-sand{fill:var(--sp-2)}
.sp-glass-burndown-spent{fill:var(--sp-2);clip-path:inset(100% 0 0);transform-box:fill-box;animation:sp-glass-burndown-drain var(--day) calc(var(--i)*var(--day) + 500ms) linear both}
.sp-glass-burndown-stripe{fill:var(--sp-2);stroke:var(--sp-card);stroke-width:1.5;transform-box:fill-box;animation:sp-glass-burndown-pile var(--day) calc(var(--i)*var(--day) + 700ms) cubic-bezier(.3,0,.6,1) both}
.sp-glass-burndown-stripe[data-alt]{fill:color-mix(in oklab,var(--sp-2) 58%,var(--sp-ink))}
.sp-glass-burndown-row{animation:sp-glass-burndown-show 200ms calc(var(--i)*var(--day) + 1000ms) both}
.sp-glass-burndown-row path{fill:none;stroke:var(--sp-edge);stroke-width:1}
.sp-glass-burndown-stream{stroke:var(--sp-2);stroke-width:3;stroke-dasharray:5 2;opacity:0;animation:sp-glass-burndown-flow 260ms linear 500ms calc(var(--of)*var(--day)/260ms) backwards}
.sp-glass-burndown-row:hover text,.sp-glass-burndown-row:hover path{font-weight:700;stroke-width:2}
@keyframes sp-glass-burndown-drain{from{clip-path:inset(0)}to{clip-path:inset(100% 0 0)}}
@keyframes sp-glass-burndown-pile{from{clip-path:inset(100% 0 0)}to{clip-path:inset(0)}}
@keyframes sp-glass-burndown-show{from{opacity:0;translate:-6px 0}}
@keyframes sp-glass-burndown-flow{from{opacity:1;stroke-dashoffset:14}to{opacity:1;stroke-dashoffset:0}}
@media (prefers-reduced-motion:reduce){.sp-glass-burndown-spent,.sp-glass-burndown-stripe,.sp-glass-burndown-row,.sp-glass-burndown-stream{animation:none}}
@media (forced-colors:active){.sp-glass-burndown-sand,.sp-glass-burndown-stripe{stroke:CanvasText;stroke-width:1}}
`;

export interface GlassBurndownProps extends Omit<ComponentProps<'figure'>, 'children'> {
  /** What the chart shows, in words. */
  label: string;
  /** Work finished on each day, oldest first. */
  days: readonly { name: string; done: number }[];
  /** All the work there was at the start. */
  total: number;
  /** What the work is counted in. */
  unit?: string;
}

const MIDDLE = 126;
const NECK = 170;
const REACH = 140;
/** Half the width of the glass, `away` pixels from the neck. */
const half = (away: number): number => 4 + 78 * Math.sin((Math.min(1, away / REACH) * Math.PI) / 1.7);
const WALL = 3;
const SLICE = 2;
/** The area of the sand space below each height, so sand can be measured by area and not by height. */
const areas = (width: (at: number) => number): number[] => Array.from({ length: REACH / SLICE + 1 }, (_, i) => i).reduce<number[]>((sum, i) => (i ? [...sum, (sum[i - 1] ?? 0) + width((i - 0.5) * SLICE) * SLICE * 2] : [0]), []);
const fromNeck = areas((away) => half(away) - WALL);
const fromFloor = areas((up) => half(REACH - up) - WALL);
/** How high sand of this area stands. */
const rise = (table: readonly number[], area: number): number => {
  const i = table.findIndex((sum) => sum >= area);
  if (i <= 0) return i ? REACH : 0;
  return (i - 1 + (area - (table[i - 1] ?? 0)) / ((table[i] ?? 0) - (table[i - 1] ?? 0))) * SLICE;
};
/** The sand between two heights of a bulb, as an outline that follows the glass. `up` turns a height into a place. */
const band = (from: number, to: number, place: (at: number) => number, width: (at: number) => number): string => {
  const steps = Array.from({ length: 13 }, (_, i) => from + ((to - from) * i) / 12);
  const side = (sign: number, list: readonly number[]): string => list.map((at) => `${(MIDDLE + sign * (width(at) - WALL)).toFixed(1)} ${place(at).toFixed(1)}`).join('L');
  return `M${side(-1, steps)}L${side(1, [...steps].reverse())}Z`;
};

/** A burndown as an hourglass. Work left is sand on top, and each day of finished work settles below as one stripe, thin when the day was slow. */
export function GlassBurndown({ label, days, total, unit = 'points', className, ...props }: GlassBurndownProps) {
  const unitArea = ((fromNeck.at(-1) ?? 1) * 0.82) / (total || 1);
  const sums = days.reduce<number[]>((list, { done }) => [...list, (list.at(-1) ?? 0) + done], [0]);
  const gone = sums.at(-1) ?? 0;
  const left = Math.max(0, total - gone);
  // Down the left side of both bulbs, across the floor and up the right side.
  const heights = Array.from({ length: 57 }, (_, i) => REACH - i * 5);
  const wall = (sign: number, list: readonly number[]): string => list.map((at) => `${(MIDDLE + sign * half(Math.abs(at))).toFixed(1)} ${(NECK - at).toFixed(1)}`).join('L');
  const outline = `M${wall(-1, heights)}L${wall(1, [...heights].reverse())}Z`;
  const up = (at: number): number => NECK - at;
  const floor = (at: number): number => NECK + REACH - at;
  const narrow = (at: number): number => half(REACH - at);
  // Labels never closer than a line of text, from the floor upwards.
  const marks = days.reduce<number[]>((list, _, i) => {
    const middle = floor(rise(fromFloor, (((sums[i] ?? 0) + (sums[i + 1] ?? 0)) / 2) * unitArea));
    return [...list, Math.min(middle + 4, (list.at(-1) ?? NECK + REACH + 16) - 16)];
  }, []);

  return (
    <>
      <Style name="glass-burndown">{css}</Style>
      <figure aria-label={label} {...props} className={classes('sp sp-glass-burndown', className)}>
        <p className="sp-glass-burndown-note">
          <b>{`${left} of ${total} ${unit} left`}</b>
          {`after ${days.length} days`}
        </p>
        <svg viewBox="0 0 320 346" aria-hidden="true" style={vars({ '--of': days.length })}>
          <path className="sp-glass-burndown-sand" d={band(0, rise(fromNeck, left * unitArea), up, half)} />
          <line className="sp-glass-burndown-stream" x1={MIDDLE} x2={MIDDLE} y1={NECK - 2} y2={floor(0)} />
          {days.map(({ name, done }, i) => {
            // What is still on top when this day starts, above what will be left after it.
            const rest = (day: number): number => rise(fromNeck, (total - (sums[day] ?? 0)) * unitArea);
            return (
              <g key={name} style={vars({ '--i': i })}>
                <path className="sp-glass-burndown-spent" d={band(rest(i + 1), rest(i), up, half)} />
                <path className="sp-glass-burndown-stripe" data-alt={i % 2 || undefined} d={band(rise(fromFloor, (sums[i] ?? 0) * unitArea), rise(fromFloor, (sums[i + 1] ?? 0) * unitArea), floor, narrow)}>
                  <title>{`${name}: ${done} ${unit}`}</title>
                </path>
              </g>
            );
          })}
          <path className="sp-glass-burndown-glass" d={outline} />
          <path className="sp-glass-burndown-shine" d={`M${MIDDLE - 66} ${NECK - 118}q-6 28 16 56M${MIDDLE - 66} ${NECK + 118}q-4-18 8-34`} />
          <rect className="sp-glass-burndown-cap" x={MIDDLE - 92} y={NECK - REACH - 12} width="184" height="12" rx="4" />
          <rect className="sp-glass-burndown-cap" x={MIDDLE - 92} y={NECK + REACH} width="184" height="12" rx="4" />
          {days.map(({ name, done }, i) => {
            const at = rise(fromFloor, (((sums[i] ?? 0) + (sums[i + 1] ?? 0)) / 2) * unitArea);
            const y = marks[i] ?? 0;
            return (
              <g key={name} className="sp-glass-burndown-row" style={vars({ '--i': i })}>
                <path d={`M${MIDDLE + narrow(at) - WALL} ${floor(at)}L222 ${y - 4}H228`} />
                <text x="234" y={y}>{`${name} · ${done}`}</text>
              </g>
            );
          })}
        </svg>
        <div className="sp-sr">
          <table>
            <caption>{label}</caption>
            <thead>
              <tr>
                <th scope="col">Day</th>
                <th scope="col">{`Done, ${unit}`}</th>
                <th scope="col">{`Left, ${unit}`}</th>
              </tr>
            </thead>
            <tbody>
              {days.map(({ name, done }, i) => (
                <tr key={name}>
                  <th scope="row">{name}</th>
                  <td>{done}</td>
                  <td>{total - (sums[i + 1] ?? 0)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </figure>
    </>
  );
}
