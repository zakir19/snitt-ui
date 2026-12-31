'use client';

import { useState, type ComponentProps } from 'react';
import { Style, classes } from '../kit/style.tsx';
import { vars } from '../kit/split.tsx';

const me = '.sp-brass-weight-stepper';
const MOST = 8;
/** Where each weight stands on the pan: a row of four, then three, then one on top. */
const PLACES = [
  [46, 0],
  [76, 0],
  [106, 0],
  [136, 0],
  [61, 1],
  [91, 1],
  [121, 1],
  [91, 2],
] as const;
/** Degrees of the needle for each weight, from empty. */
const STEP = 27;
const ORIGIN = -(MOST / 2) * STEP;

// lint-ok: physical - a scale reads clockwise in both directions
const css = `
${me}{display:flex;align-items:center;gap:14px;width:272px}
${me}{--brass:light-dark(oklch(.74 .11 82),oklch(.78 .11 85))}
${me} svg{flex:none;overflow:visible;direction:ltr}
${me}-pan{translate:0 var(--sink);transition:translate 520ms 190ms linear(0,1.9 14%,.3 30%,1.45 46%,.8 62%,1.1 78%,1)}
${me}-weight{translate:0 -46px;opacity:0;transition:translate 180ms ease-in,opacity 140ms}
${me}-weight[data-on]{translate:0 0;opacity:1;transition:translate 240ms cubic-bezier(.55,0,.9,.55),opacity 80ms}
/* It goes well past the new weight and rocks back and forth before it believes it. */
${me}-needle{transform-origin:106px 190px;rotate:var(--turn);transition:rotate 1300ms 190ms linear(0,.2 5%,.78 11%,1.38 18%,1.46 21%,1.2 27%,.82 34%,.74 37%,.9 43%,1.1 50%,1.14 53%,1.04 59%,.95 66%,.94 69%,1.02 77%,1.03 83%,.99 91%,1)}
${me}-side{display:grid;justify-items:center;gap:8px}
${me} output{font-size:22px;font-weight:700;font-variant-numeric:tabular-nums;white-space:nowrap}
${me} button{width:48px;height:48px;border:1.5px solid var(--sp-edge);border-radius:50%;background:var(--sp-card);font-size:24px;line-height:1;transition:scale var(--sp-press)}
${me} button:active:not([aria-disabled=true]){scale:.9}
${me} button[aria-disabled=true]{border-color:var(--sp-line);color:var(--sp-quiet);cursor:default}
@media (prefers-reduced-motion:reduce){${me}-pan,${me}-needle,${me} button{transition:none}${me}-weight,${me}-weight[data-on]{translate:0 0;transition:opacity 150ms}}
@media (forced-colors:active){${me} svg{forced-color-adjust:auto}${me}-weight path{stroke:CanvasText;stroke-width:1.5}}
`;

export interface BrassWeightStepperProps extends Omit<ComponentProps<'div'>, 'defaultValue' | 'onChange'> {
  /** What is being weighed. Names the whole control. */
  label: string;
  /** Unit after the number. One weight is one of it. */
  unit?: string;
  /** Names of the two buttons. */
  buttonLabels?: { more: string; less: string };
  /** Where it starts. */
  defaultValue?: number;
  /** Highest number, 8 at most. */
  max?: number;
  /** Called with the new number. */
  onValueChange?: (value: number) => void;
}

/**
 * A stepper that is a balance. Plus sets another weight on the pan, the pan
 * sinks, and the needle swings past the new count before it steadies.
 */
export function BrassWeightStepper({ label, unit = 'kg', buttonLabels = { more: 'Add a weight', less: 'Take a weight off' }, defaultValue = 2, max = MOST, onValueChange, className, ...props }: BrassWeightStepperProps) {
  const limit = Math.min(MOST, max);
  const [value, setValue] = useState(Math.min(limit, Math.max(0, defaultValue)));

  const step = (by: number): void => {
    const next = Math.min(limit, Math.max(0, value + by));
    if (next === value) return;
    setValue(next);
    onValueChange?.(next);
  };

  return (
    <>
      <Style name="brass-weight-stepper">{css}</Style>
      <div role="group" aria-label={label} {...props} className={classes('sp sp-brass-weight-stepper', className)}>
        <svg viewBox="0 0 212 236" width="198" height="220" fill="none" strokeLinecap="round" aria-hidden="true">
          <g className="sp-brass-weight-stepper-pan" style={vars({ '--sink': `${value * 1.5}px` })}>
            <path d="M106 98V134" stroke="var(--sp-ink)" strokeWidth="9" />
            {PLACES.map(([x, row], index) => (
              <g key={index} className="sp-brass-weight-stepper-weight" data-on={index < value || undefined}>
                <path d={`M${x} ${90 - row * 25}h28l-2.500-19q-.5-3-4-3h-15q-3.500 0-4 3z`} fill="var(--brass)" stroke="var(--sp-ink)" strokeWidth="1.500" />
                <path d={`M${x + 10} ${68 - row * 25}v-3q4-3 8 0v3`} fill="var(--brass)" stroke="var(--sp-ink)" strokeWidth="1.500" />
                <path d={`M${x + 7} ${73 - row * 25}v12`} stroke="#fff" strokeWidth="2.500" opacity=".55" />
              </g>
            ))}
            <path d="M30 94H182Q180 103 168 103H44Q32 103 30 94Z" fill="var(--sp-soft)" stroke="var(--sp-ink)" strokeWidth="2.500" strokeLinejoin="round" />
          </g>
          <path d="M54 130H158Q170 130 172 142L188 222Q190 232 180 232H32Q22 232 24 222L40 142Q42 130 54 130Z" fill="var(--sp-soft)" stroke="var(--sp-ink)" strokeWidth="2.500" />
          <circle cx="106" cy="190" r="50" fill="var(--sp-card)" stroke="var(--sp-ink)" strokeWidth="2.500" />
          {Array.from({ length: MOST + 1 }, (_, mark) => {
            const turn = ((ORIGIN + mark * STEP - 90) * Math.PI) / 180;
            const at = (r: number): [string, string] => [(106 + Math.cos(turn) * r).toFixed(1), (190 + Math.sin(turn) * r).toFixed(1)];
            const [x, y] = at(34.5);
            return (
              <g key={mark}>
                <path d={`M${at(43).join(' ')}L${at(47).join(' ')}`} stroke="var(--sp-ink)" strokeWidth="2" />
                {mark % 2 === 0 && (
                  <text x={x} y={y} dy=".35em" textAnchor="middle" fontSize="12" fill="var(--sp-ink)">
                    {mark}
                  </text>
                )}
              </g>
            );
          })}
          <g className="sp-brass-weight-stepper-needle" style={vars({ '--turn': `${ORIGIN + value * STEP}deg` })}>
            <path d="M102.500 198L106 162L109.500 198Z" fill="var(--sp-bad)" stroke="var(--sp-bad)" strokeWidth="1.500" strokeLinejoin="round" />
          </g>
          <circle cx="106" cy="190" r="6" fill="var(--sp-ink)" />
        </svg>
        <div className="sp-brass-weight-stepper-side">
          <button type="button" aria-label={buttonLabels.more} aria-disabled={value >= limit} onClick={() => step(1)}>
            +
          </button>
          <output dir="auto">{`${value} ${unit}`}</output>
          <button type="button" aria-label={buttonLabels.less} aria-disabled={value <= 0} onClick={() => step(-1)}>
            −
          </button>
        </div>
      </div>
    </>
  );
}
