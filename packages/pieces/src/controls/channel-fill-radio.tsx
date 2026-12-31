'use client';

import { useId, useRef, useState, type ComponentProps, type ReactNode } from 'react';
import { animate } from '../kit/spring.ts';
import { Style, classes } from '../kit/style.tsx';
import { vars } from '../kit/split.tsx';

const ROW = 64;

// lint-ok: physical - a wave runs across a round well, the same in both directions
const css = `
.sp-channel-fill-radio{min-width:0;width:min(100%,320px);margin:0;border:0;padding:0}
.sp-channel-fill-radio legend{margin-block-end:8px;padding:0;font-size:14px;font-weight:650}
.sp-channel-fill-radio-bed{position:relative}
.sp-channel-fill-radio-channel,.sp-channel-fill-radio-water{position:absolute;inset-inline-start:16px;top:${ROW / 2}px;height:calc(100% - ${ROW}px);width:12px}
.sp-channel-fill-radio-channel{background:var(--sp-soft);box-shadow:inset 0 0 0 1.5px var(--sp-edge)}
.sp-channel-fill-radio-water{z-index:1;background:var(--sp-tone);clip-path:inset(0 0 100% 0)}
.sp-channel-fill-radio-option{position:relative;display:flex;align-items:center;gap:16px;height:${ROW}px}
.sp-channel-fill-radio-option input{position:absolute;z-index:3;inset:0;width:100%;height:100%;opacity:0;cursor:pointer}
.sp-channel-fill-radio-well{position:relative;z-index:2;flex:none;width:44px;height:44px;overflow:clip;border:2px solid var(--sp-edge);border-radius:50%;background:var(--sp-card);box-shadow:inset 0 3px 7px light-dark(rgb(0 0 0/.14),rgb(0 0 0/.55));transition:border-color 160ms}
.sp-channel-fill-radio-level{position:absolute;inset-inline:-25%;top:0;bottom:-20px;translate:0 52px;transition:translate 260ms cubic-bezier(.5,0,.8,.6)}
.sp-channel-fill-radio-level::before{content:'';position:absolute;left:-50%;top:-5px;width:200%;height:100%;background:radial-gradient(11px 3px at 11px 6px,var(--sp-tone) 98%,transparent) 0 0/22px 6px repeat-x,linear-gradient(transparent 5px,var(--sp-tone) 5px)}
.sp-channel-fill-radio-option input:checked~.sp-channel-fill-radio-well{border-color:var(--sp-tone)}
.sp-channel-fill-radio-option input:checked~.sp-channel-fill-radio-well .sp-channel-fill-radio-level{translate:0 11px;transition:translate 620ms linear(0,.3 18%,.72 38%,1.08 56%,1.13 62%,.96 76%,1.03 88%,1) 250ms}
.sp-channel-fill-radio-option input:checked~.sp-channel-fill-radio-well .sp-channel-fill-radio-level::before{animation:sp-channel-fill-radio-slosh 1100ms ease-out 250ms}
.sp-channel-fill-radio-option:has(:focus-visible) .sp-channel-fill-radio-well{outline:2px solid var(--sp-ring);outline-offset:3px}
.sp-channel-fill-radio-text{display:grid;line-height:1.3}
.sp-channel-fill-radio-text b{font-weight:600}
.sp-channel-fill-radio-text small{font-size:13px;color:var(--sp-quiet)}
.sp-channel-fill-radio:disabled{opacity:.5}
@keyframes sp-channel-fill-radio-slosh{from{translate:-44px 0;rotate:-14deg}25%{rotate:10deg}50%{rotate:-6deg}75%{rotate:3deg}to{translate:0 0;rotate:0deg}}
@media (prefers-reduced-motion:reduce){
.sp-channel-fill-radio-level,.sp-channel-fill-radio-option input:checked~.sp-channel-fill-radio-well .sp-channel-fill-radio-level{transition:none}
.sp-channel-fill-radio-option input:checked~.sp-channel-fill-radio-well .sp-channel-fill-radio-level::before{animation:none}
}
@media (forced-colors:active){.sp-channel-fill-radio-option input:checked~.sp-channel-fill-radio-well{background:Highlight}}
`;

export interface ChannelFillRadioProps extends Omit<ComponentProps<'fieldset'>, 'onChange' | 'defaultValue'> {
  /** The question the options answer. */
  legend: ReactNode;
  /** The choices, top to bottom. */
  options: readonly { value: string; label: ReactNode; hint?: ReactNode }[];
  /** Chosen at the start. */
  defaultValue?: string;
  /** Name of the radios in a form. */
  name?: string;
  /** Called with the new choice. */
  onValueChange?: (value: string) => void;
}

/**
 * Radio buttons as wells joined by a channel. The water drains from the old
 * well, runs along the channel and fills the new one.
 */
export function ChannelFillRadio({ legend, options, defaultValue, name, onValueChange, className, ...props }: ChannelFillRadioProps) {
  const own = useId();
  const [value, setValue] = useState(defaultValue);
  const water = useRef<HTMLSpanElement>(null);

  const flow = (next: string): void => {
    const from = options.findIndex((option) => option.value === value);
    const to = options.findIndex((option) => option.value === next);
    setValue(next);
    onValueChange?.(next);
    if (from < 0 || options.length < 2) return;
    const length = options.length - 1;
    const between = (a: number, b: number): string => `inset(${(Math.min(a, b) / length) * 100}% 0 ${100 - (Math.max(a, b) / length) * 100}% 0)`;
    // The front leaves first, the tail follows it in.
    animate(water.current, { clipPath: [between(from, from), between(from, to), between(to, to)], offset: [0, 0.48, 1] }, { duration: 520, easing: 'cubic-bezier(.45,0,.45,1)' });
  };

  return (
    <>
      <Style name="channel-fill-radio">{css}</Style>
      <fieldset {...props} className={classes('sp sp-channel-fill-radio', className)}>
        <legend>{legend}</legend>
        <div className="sp-channel-fill-radio-bed">
          <span className="sp-channel-fill-radio-channel" aria-hidden="true" />
          <span ref={water} className="sp-channel-fill-radio-water" aria-hidden="true" />
          {options.map((option, index) => (
            <label key={option.value} className="sp-channel-fill-radio-option" style={vars({ '--i': index })}>
              <input type="radio" name={name ?? own} value={option.value} checked={value === option.value} onChange={() => flow(option.value)} />
              <span className="sp-channel-fill-radio-well" aria-hidden="true">
                <span className="sp-channel-fill-radio-level" />
              </span>
              <span className="sp-channel-fill-radio-text">
                <b>{option.label}</b>
                {option.hint && <small>{option.hint}</small>}
              </span>
            </label>
          ))}
        </div>
      </fieldset>
    </>
  );
}
