'use client';

import { useId, useState, type ComponentProps } from 'react';
import { formatNumber } from '../kit/scale.ts';
import { vars } from '../kit/split.tsx';
import { Style, classes } from '../kit/style.tsx';

const css = `
.sp-leaky-pail{display:grid;gap:8px;width:100%;max-width:340px;color:var(--sp-ink);font-variant-numeric:tabular-nums}
.sp-leaky-pail-out{font-size:13px;line-height:1.4;color:var(--sp-quiet);min-height:4.2em}
.sp-leaky-pail-out b{display:block;font-size:30px;line-height:1.2;font-weight:750;letter-spacing:-.02em;color:var(--sp-ink)}
.sp-leaky-pail-stage{direction:ltr}
.sp-leaky-pail-stage>svg{width:100%;height:auto;overflow:visible}
.sp-leaky-pail-water{fill:var(--sp-1);transition:translate 900ms var(--sp-both)}
.sp-leaky-pail-wave{animation:sp-leaky-pail-wave 1.6s linear infinite}
.sp-leaky-pail-pail{fill:none;stroke:var(--sp-ink);stroke-width:3;stroke-linejoin:round;stroke-linecap:round}
.sp-leaky-pail-tick{stroke:var(--sp-edge);stroke-width:1.5}
.sp-leaky-pail text{fill:var(--sp-quiet);font-size:12px}
.sp-leaky-pail-jet{stroke:var(--sp-1);stroke-linecap:round;stroke-dasharray:13 4;transform-box:fill-box;transform-origin:50% 0;animation:sp-leaky-pail-run .34s linear infinite;transition:scale var(--sp-settle) 120ms,opacity 100ms 120ms,stroke-width 900ms}
.sp-leaky-pail-jet[data-plugged]{scale:1 0;opacity:0;transition:scale 260ms ease-in,opacity 60ms 220ms}
.sp-leaky-pail-hole{fill:var(--sp-ink)}
.sp-leaky-pail-cork{fill:var(--sp-8);stroke:var(--sp-ink);stroke-width:2;stroke-linejoin:round;transition:translate 200ms var(--sp-out),opacity 120ms 120ms}
.sp-leaky-pail-cork[data-in]{translate:0 0;opacity:1;transition:translate var(--sp-loose),opacity 80ms}
.sp-leaky-pail-cork:not([data-in]){translate:0 26px;opacity:0}
.sp-leaky-pail-drop{fill:var(--sp-1);animation:sp-leaky-pail-drop 1.1s calc(var(--i)*-.37s) cubic-bezier(.5,0,1,1) infinite}
.sp-leaky-pail-holes{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px;margin-top:2px}
.sp-leaky-pail-hit{display:grid;align-content:start;justify-items:center;min-height:58px;padding:6px 4px;border:1.5px solid var(--sp-edge);border-radius:10px;background:var(--sp-card);text-align:center;font-size:12px;line-height:1.3;transition:scale var(--sp-press),background-color 160ms,color 160ms,border-color 160ms}
.sp-leaky-pail-hit:active{scale:.96}
.sp-leaky-pail-hit b{font-size:15px}
.sp-leaky-pail-hit[aria-pressed=true]{background:var(--sp-ink);border-color:var(--sp-ink);color:var(--sp-paper)}
@keyframes sp-leaky-pail-wave{to{translate:-40px 0}}
@keyframes sp-leaky-pail-run{to{stroke-dashoffset:-17}}
@keyframes sp-leaky-pail-drop{0%{translate:0 0;opacity:0}15%{opacity:1}90%{opacity:1}100%{translate:0 var(--fall);opacity:0}}
@media (prefers-reduced-motion:reduce){.sp-leaky-pail-wave,.sp-leaky-pail-jet,.sp-leaky-pail-drop{animation:none}.sp-leaky-pail-water,.sp-leaky-pail-hit{transition:none}.sp-leaky-pail-jet,.sp-leaky-pail-cork{transition:opacity 150ms!important}}
@media (forced-colors:active){.sp-leaky-pail-jet{stroke:CanvasText}.sp-leaky-pail-water{fill:GrayText}.sp-leaky-pail-hit[aria-pressed=true]{forced-color-adjust:none;background:Highlight;color:HighlightText}}
`;

export interface LeakyPailProps extends Omit<ComponentProps<'figure'>, 'children'> {
  /** What the chart shows, in words. */
  label: string;
  /** How many came in at the top. */
  start: number;
  /** Where they were lost, the lowest hole last. Up to three. */
  leaks: readonly { name: string; lost: number }[];
  /** What is counted, in the plural. */
  unit?: string;
}

const FLOOR = 228;
const RIM = 44;
/** Where the holes are in the floor, one above each button. */
const HOLES = [50, 150, 250];
/** The right wall of the pail at a height. It widens towards the rim. */
const wall = (y: number): number => 278 + ((FLOOR - y) / (FLOOR - RIM)) * 18;

/** A funnel as a leaking pail. The water stands at how many stayed, and plugging a labelled hole lifts it to where it would have been. */
export function LeakyPail({ label, start, leaks, unit = 'customers', className, ...props }: LeakyPailProps) {
  const id = useId();
  const [plugged, setPlugged] = useState<readonly number[]>([]);
  const stayed = start - leaks.reduce((sum, { lost }, i) => sum + (plugged.includes(i) ? 0 : lost), 0);
  const level = FLOOR - (stayed / (start || 1)) * (FLOOR - RIM - 12);
  const open = leaks.length - plugged.length;

  return (
    <>
      <Style name="leaky-pail">{css}</Style>
      <figure aria-label={label} {...props} className={classes('sp sp-leaky-pail', className)}>
        <p className="sp-leaky-pail-out" role="status">
          <b>{`${formatNumber(stayed)} stayed`}</b>
          {`of ${formatNumber(start)} ${unit}${plugged.length ? `, with ${plugged.length} ${plugged.length === 1 ? 'hole' : 'holes'} plugged` : `. Plug a hole to see what it costs.`}`}
        </p>
        <div className="sp-leaky-pail-stage">
          <svg viewBox="0 0 300 268" aria-hidden="true">
            <clipPath id={id}>
              <path d={`M${300 - wall(RIM)} ${RIM}H${wall(RIM)}L${wall(FLOOR)} ${FLOOR}H${300 - wall(FLOOR)}Z`} />
            </clipPath>
            {[0, 1, 2].map((i) => (
              <path key={i} className="sp-leaky-pail-drop" style={vars({ '--i': i, '--fall': `${level - 40}px` })} d="M150 24q6 9 6 13a6 6 0 0 1-12 0q0-4 6-13Z" />
            ))}
            <path className="sp-leaky-pail-pail" d="M114 10H142q8 0 8 8v4M140 22h20" />
            <g clipPath={`url(#${id})`}>
              <g className="sp-leaky-pail-water" style={{ translate: `0 ${level}px` }}>
                <path className="sp-leaky-pail-wave" d={`M-20 0${'q10 -5 20 0t20 0'.repeat(10)}V260H-20Z`} />
              </g>
            </g>
            <path className="sp-leaky-pail-pail" d={`M${300 - wall(RIM)} ${RIM}L${300 - wall(FLOOR)} ${FLOOR}H${wall(FLOOR)}L${wall(RIM)} ${RIM}`} />
            {[0.25, 0.5, 0.75, 1].map((share) => {
              const y = FLOOR - share * (FLOOR - RIM - 12);
              return <line key={share} className="sp-leaky-pail-tick" x1={wall(y) - 1} x2={wall(y) - 12} y1={y} y2={y} />;
            })}
            {leaks.slice(0, 3).map(({ name }, i) => {
              const x = HOLES[i] ?? 0;
              // The higher the water stands, the harder it runs out.
              const force = Math.sqrt(Math.max(0, FLOOR - level) / (FLOOR - RIM));
              return (
                <g key={name}>
                  <line className="sp-leaky-pail-jet" data-plugged={plugged.includes(i) || undefined} x1={x} x2={x} y1={FLOOR + 3} y2={266} style={{ strokeWidth: 2 + force * 7 }} />
                  <rect className="sp-leaky-pail-hole" x={x - 7} y={FLOOR - 3} width="14" height="6" rx="2" />
                  <path className="sp-leaky-pail-cork" data-in={plugged.includes(i) || undefined} d={`M${x - 6} ${FLOOR - 4}H${x + 6}L${x + 9} ${FLOOR + 14}H${x - 9}Z`} />
                </g>
              );
            })}
          </svg>
          <div className="sp-leaky-pail-holes">
            {leaks.slice(0, 3).map(({ name, lost }, i) => (
              <button
                key={name}
                type="button"
                className="sp-leaky-pail-hit"
                aria-pressed={plugged.includes(i)}
                onClick={() => setPlugged((now) => (now.includes(i) ? now.filter((other) => other !== i) : [...now, i]))}
              >
                <b>{plugged.includes(i) ? `+${formatNumber(lost)}` : `−${formatNumber(lost)}`}</b>
                <span>{name}</span>
                <span className="sp-sr">, plug this hole</span>
              </button>
            ))}
          </div>
        </div>
        <span className="sp-sr">{`${open} holes open`}</span>
        <div className="sp-sr">
          <table>
            <caption>{label}</caption>
            <thead>
              <tr>
                <th scope="col">Where</th>
                <th scope="col">{unit}</th>
              </tr>
            </thead>
            <tbody>
              {[{ name: 'Came in', lost: start }, ...leaks, { name: 'Stayed', lost: stayed }].map(({ name, lost }) => (
                <tr key={name}>
                  <th scope="row">{name}</th>
                  <td>{formatNumber(lost)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </figure>
    </>
  );
}
