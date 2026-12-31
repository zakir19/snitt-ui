'use client';

import { useId, useState, type ComponentProps, type ReactNode } from 'react';
import { Style, classes } from '../kit/style.tsx';
import { vars } from '../kit/split.tsx';

const me = '.sp-conker-radio';
// A pendulum: it starts from rest, swings past and rocks a few times.
const swing = 'linear(0,0.057,0.199,0.386,0.583,0.768,0.923,1.04,1.119,1.161,1.174,1.164,1.139,1.107,1.072,1.04,1.013,0.993,0.979,0.972,0.97,0.972,0.976,0.981,0.987,0.993,0.998,1.001,1.004,1.005,1.005,1.005,1)';
const [PIN, LENGTH, SPREAD] = [12, 128, 42];

// lint-ok: physical - the string hangs from the middle, the right to left case mirrors the angle
const css = `
${me}{min-width:0;width:272px;margin:0;border:0;padding:0;text-align:center}
${me} legend{width:100%;margin-block-end:6px;padding:0;font-size:14px;font-weight:650}
${me}-field{position:relative;height:${PIN + LENGTH + 58}px;margin-inline:auto;width:272px}
${me}-option{position:absolute;width:92px;height:72px;translate:var(--x) var(--y);left:90px;top:-15px;font-size:14px;line-height:1.25}
[dir=rtl] ${me}-option{translate:calc(var(--x) * -1) var(--y)}
${me} input{position:absolute;inset:0;width:100%;height:100%;opacity:0}
${me}-ring{position:absolute;left:31px;top:0;width:30px;height:30px;border:2px solid var(--sp-edge);border-radius:50%;background:var(--sp-card);transition:border-color 200ms}
${me} input:checked~${me}-ring{border-color:var(--sp-tone);transition-delay:180ms}
${me} input:focus-visible~${me}-ring{outline:2px solid var(--sp-ring);outline-offset:3px}
${me}-text{position:absolute;inset-inline:0;top:44px;pointer-events:none}
${me} input:checked~${me}-text{font-weight:700}
${me}-pin{position:absolute;z-index:1;left:130px;top:${PIN - 6}px;width:12px;height:12px;border-radius:50%;background:var(--sp-ink);box-shadow:inset 0 0 0 3px var(--sp-edge)}
${me}-string{position:absolute;z-index:2;left:136px;top:${PIN}px;width:0;height:${LENGTH}px;rotate:var(--a);transform-origin:0 0;transition:rotate 1300ms ${swing};pointer-events:none}
[dir=rtl] ${me}-string{rotate:calc(var(--a) * -1)}
${me}-string::before{content:'';position:absolute;left:-.75px;top:0;width:1.5px;height:100%;background:var(--sp-ink)}
${me}-nut{position:absolute;left:-11px;top:${LENGTH - 11}px;width:22px;height:22px;border-radius:50%;background:var(--sp-tone);box-shadow:inset -3px -4px 0 rgb(0 0 0/.18)}
${me}-nut::after{content:'';position:absolute;left:5px;top:4px;width:6px;height:4px;border-radius:50%;background:var(--sp-on-tone);rotate:-35deg;opacity:.7}
/* The loose end below the knot trails behind: it takes the angle back more slowly than the string takes it on. */
${me}-tail{position:absolute;left:-.75px;top:${LENGTH + 10}px;width:1.5px;height:13px;background:var(--sp-ink);transform-origin:50% 0;rotate:calc(var(--a) * -1);transition:rotate 1500ms 60ms ${swing}}
[dir=rtl] ${me}-tail{rotate:var(--a)}
${me}-tail::before{content:'';position:absolute;left:-2.25px;top:0;width:6px;height:6px;border-radius:50%;background:var(--sp-ink)}
@media (prefers-reduced-motion:reduce){${me}-string,${me}-tail,${me}-ring{transition:none}}
@media (forced-colors:active){${me}-string::before,${me}-nut,${me}-tail,${me}-tail::before,${me}-pin{background:CanvasText;forced-color-adjust:none}}
`;

export interface ConkerRadioProps extends Omit<ComponentProps<'fieldset'>, 'onChange' | 'defaultValue'> {
  /** The question the options answer. */
  legend: ReactNode;
  /** Two or three short choices, left to right. */
  options: readonly { value: string; label: ReactNode }[];
  /** Chosen at the start. The first one when left out. */
  defaultValue?: string;
  /** Name of the radios in a form. */
  name?: string;
  /** Called with the new choice. */
  onValueChange?: (value: string) => void;
}

/**
 * Radio buttons under one hanging conker. It swings on its string from a single
 * pin to the option you choose, and rocks until it rests there.
 */
export function ConkerRadio({ legend, options, defaultValue, name, onValueChange, className, ...props }: ConkerRadioProps) {
  const own = useId();
  const [value, setValue] = useState(defaultValue ?? options[0]?.value);
  const angle = (index: number): number => (options.length < 2 ? 0 : (index / (options.length - 1)) * 2 * SPREAD - SPREAD);
  const chosen = Math.max(0, options.findIndex((option) => option.value === value));

  return (
    <>
      <Style name="conker-radio">{css}</Style>
      <fieldset {...props} className={classes('sp sp-conker-radio', className)}>
        <legend>{legend}</legend>
        <div className="sp-conker-radio-field">
          <span className="sp-conker-radio-pin" aria-hidden="true" />
          {options.map((option, index) => {
            const turn = (angle(index) * Math.PI) / 180;
            return (
              <label key={option.value} className="sp-conker-radio-option" style={vars({ '--x': `${(Math.sin(turn) * LENGTH).toFixed(1)}px`, '--y': `${(PIN + Math.cos(turn) * LENGTH).toFixed(1)}px` })}>
                <input
                  type="radio"
                  name={name ?? own}
                  value={option.value}
                  checked={value === option.value}
                  onChange={() => {
                    setValue(option.value);
                    onValueChange?.(option.value);
                  }}
                />
                <span className="sp-conker-radio-ring" aria-hidden="true" />
                <span className="sp-conker-radio-text">{option.label}</span>
              </label>
            );
          })}
          {/* A positive angle turns the foot of the string to the left, hence the minus. */}
          <span className="sp-conker-radio-string" style={vars({ '--a': `${-angle(chosen)}deg` })} aria-hidden="true">
            <span className="sp-conker-radio-nut" />
            <span className="sp-conker-radio-tail" />
          </span>
        </div>
      </fieldset>
    </>
  );
}
