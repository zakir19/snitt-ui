'use client';

import { useId, useState, type ComponentProps } from 'react';
import { vars } from '../kit/split.tsx';
import { Style, classes } from '../kit/style.tsx';

const me = '.sp-chasing-mercury';
/** Where the scale starts and ends, in pixels of the drawing. */
const [FROM, TO] = [52, 268];

// lint-ok: physical - a thermometer is read from the bulb, mirrored as a whole for right to left
const css = `
${me}{display:grid;gap:4px;width:288px}
${me}-head{display:flex;justify-content:space-between;align-items:baseline;gap:12px}
${me}-head b{font-size:28px;font-variant-numeric:tabular-nums;line-height:1.1}
${me}-head span{font-weight:600}
${me}-stage{position:relative;height:104px}
${me} svg{overflow:visible;direction:ltr}
[dir=rtl] ${me} svg{scale:-1 1}
[dir=rtl] ${me} svg text{transform-box:fill-box;transform-origin:center;scale:-1 1}
${me} input{position:absolute;top:0;inset-inline-start:${FROM - 22}px;width:${TO - FROM + 44}px;height:88px;appearance:none;opacity:0;touch-action:none}
${me} input::-webkit-slider-thumb{appearance:none;width:44px;height:88px;cursor:grab}
${me} input::-moz-range-thumb{width:44px;height:88px;border:0;cursor:grab}
${me}-mercury{translate:var(--x) 0;transition:translate 700ms linear}
${me}-marker{translate:var(--x) 0}
${me}-clip{transform-origin:0 56px}
${me}[data-way=met] ${me}-clip{animation:sp-chasing-mercury-touch 520ms var(--sp-out)}
${me}-halo{fill:none;stroke:var(--sp-tone);stroke-width:2;opacity:0}
${me}[data-way=met] ${me}-halo{animation:sp-chasing-mercury-ring 800ms ease-out}
/* The meniscus bulges while the column climbs and pulls hollow while it sinks. */
${me}-cap{fill:var(--sp-ink);scale:1 1;transition:scale var(--sp-loose)}
${me}[data-way=up] ${me}-cap{scale:1.9 1}
${me}[data-way=down] ${me}-cap{scale:.25 1}
${me}-stage:has(input:focus-visible) ${me}-tag{stroke:var(--sp-ring);stroke-width:4}
${me}-status{color:var(--sp-quiet);font-size:14px;min-height:21px}
${me}[data-way=met] ${me}-status{color:var(--sp-ink);font-weight:600}
@keyframes sp-chasing-mercury-touch{30%{scale:1 1.14}60%{scale:1 .95}}
@keyframes sp-chasing-mercury-ring{from{opacity:1;r:6px}to{opacity:0;r:26px}}
@media (prefers-reduced-motion:reduce){${me}-mercury,${me}-cap{transition:none}${me}[data-way] :is(${me}-clip,${me}-halo){animation:none}}
@media (forced-colors:active){${me}-ghost{display:none}${me}-tube{stroke:CanvasText}${me}-mercury rect,${me}-cap,${me}-bulb{fill:CanvasText}${me}-tag{fill:Canvas;stroke:Highlight}${me}-clip path,${me}-clip line{stroke:Highlight}}
`;

export interface ChasingMercuryProps extends Omit<ComponentProps<'div'>, 'defaultValue' | 'onChange'> {
  /** What is being heated. */
  label: string;
  /** The temperature the sensor reads now. The column creeps after it. */
  current: number;
  /** Start of the scale. */
  min?: number;
  /** End of the scale. */
  max?: number;
  /** The wanted temperature at the start. */
  defaultValue?: number;
  /** Called with the new wanted temperature. */
  onValueChange?: (value: number) => void;
  /** Words under the tube. `{now}` is the reading, `{goal}` the target. */
  labels?: { up: string; down: string; met: string };
}

/**
 * A thermostat as a thermometer. The clip that marks your target jumps at once,
 * and the mercury for the real room creeps after it until they touch.
 */
export function ChasingMercury({ label, current, min = 10, max = 28, defaultValue = 21, onValueChange, labels = { up: 'Warming, {now} now', down: 'Cooling, {now} now', met: 'The room is at {goal}' }, className, ...props }: ChasingMercuryProps) {
  const [goal, setGoal] = useState(defaultValue);
  const tube = useId();
  const x = (degrees: number): number => FROM + ((Math.min(max, Math.max(min, degrees)) - min) / (max - min || 1)) * (TO - FROM);
  const way = Math.abs(goal - current) < 0.05 ? 'met' : goal > current ? 'up' : 'down';
  const shown = (degrees: number): string => `${Number(degrees.toFixed(1))}°`;

  return (
    <>
      <Style name="chasing-mercury">{css}</Style>
      <div role="group" aria-label={label} {...props} data-way={way} className={classes('sp sp-chasing-mercury', className)}>
        <div className="sp-chasing-mercury-head">
          <span>{label}</span>
          <b dir="ltr">{shown(goal)}</b>
        </div>
        <div className="sp-chasing-mercury-stage">
          <svg viewBox="0 0 288 104" width="288" height="104" fill="none" strokeLinecap="round" aria-hidden="true">
            <clipPath id={tube}>
              <rect x="30" y="47" width={TO - 18} height="18" rx="9" />
            </clipPath>
            <path className="sp-chasing-mercury-tube" d={`M38 43H${TO + 10}a13 13 0 0 1 0 26H38A22 22 0 1 1 38 43Z`} fill="var(--sp-card)" stroke="var(--sp-edge)" strokeWidth="2" />
            <circle className="sp-chasing-mercury-bulb" cx="22" cy="56" r="16" fill="var(--sp-ink)" />
            <g clipPath={`url(#${tube})`}>
              {/* What is still to go: the column has to fill this. */}
              <rect className="sp-chasing-mercury-ghost" x={-TO} y="47" width={TO} height="18" fill="var(--sp-tone-soft)" style={{ translate: `${x(goal).toFixed(1)}px` }} />
              <g className="sp-chasing-mercury-mercury" style={vars({ '--x': `${x(current)}px` })}>
                <rect x={-TO} y="49" width={TO} height="14" fill="var(--sp-ink)" />
                <ellipse className="sp-chasing-mercury-cap" cy="56" rx="5" ry="7" />
              </g>
            </g>
            <path d="M28 56h12" stroke="var(--sp-ink)" strokeWidth="14" />
            <path d="M14 50q3-5 8-5" stroke="#fff" strokeWidth="2" opacity=".55" />
            {Array.from({ length: max - min + 1 }, (_, index) => {
              const degrees = min + index;
              const long = degrees % 5 === 0;
              return (
                <g key={index}>
                  <path d={`M${x(degrees)} 73v${long ? 9 : 4}`} stroke="var(--sp-edge)" strokeWidth={long ? 2 : 1} />
                  {long && (
                    <text x={x(degrees)} y="98" textAnchor="middle" fontSize="13" fill="var(--sp-quiet)">
                      {degrees}
                    </text>
                  )}
                </g>
              );
            })}
            <g className="sp-chasing-mercury-marker" style={vars({ '--x': `${x(goal)}px` })}>
              <circle className="sp-chasing-mercury-halo" cy="56" r="6" />
              <g className="sp-chasing-mercury-clip">
                <line y1="30" y2="70" stroke="var(--sp-tone)" strokeWidth="3" />
                <path d="M-5 40H5M-5 72H5" stroke="var(--sp-tone)" strokeWidth="3" />
                <rect className="sp-chasing-mercury-tag" x="-15" y="4" width="30" height="28" rx="8" fill="var(--sp-tone)" />
                <path d="M-5 13v10M0 13v10M5 13v10" stroke="var(--sp-on-tone)" strokeWidth="2" />
              </g>
            </g>
          </svg>
          <input
            type="range"
            min={min}
            max={max}
            step={0.5}
            value={goal}
            aria-label={label}
            aria-valuetext={shown(goal)}
            data-grab
            onChange={(event) => {
              const next = Number(event.target.value);
              setGoal(next);
              onValueChange?.(next);
            }}
          />
        </div>
        <div className="sp-chasing-mercury-status" role="status">
          {labels[way].replace('{now}', shown(current)).replace('{goal}', shown(goal))}
        </div>
      </div>
    </>
  );
}
