'use client';

import { useId, useState, type ComponentProps, type ReactNode } from 'react';
import { Style, classes } from '../kit/style.tsx';
import { vars } from '../kit/split.tsx';

const me = '.sp-shoji-screen-segment';

const css = `
${me}{--wood:light-dark(oklch(.36 .025 65),oklch(.63 .035 70));min-width:0;width:min(100%,312px);margin:0;border:0;padding:0}
${me} legend{margin-block-end:12px;padding:0;font-size:14px;font-weight:650}
${me}-frame{position:relative;border-block:7px solid var(--wood);border-inline:4px solid var(--wood);border-radius:5px;background:var(--sp-card)}
${me}-row{display:flex;height:76px;overflow:clip}
${me}-row label{position:relative;display:grid;flex:1;place-items:center;min-width:0;padding-inline:6px;text-align:center;font-size:15px;line-height:1.2}
${me} input{position:absolute;z-index:4;inset:0;width:100%;height:100%;opacity:0}
${me} input:checked+span{font-weight:700}
${me}-row label:has(:focus-visible){outline:2px solid var(--sp-ring);outline-offset:-5px}
${me}-track{position:absolute;inset:0;overflow:clip;pointer-events:none}
${me}-screen{position:absolute;z-index:1;inset-block:0;inset-inline-start:0;width:calc(100% / var(--n));translate:calc(var(--at) * 100%);border:3px solid var(--wood);background:color-mix(in oklab,var(--sp-soft) 40%,transparent);transition:translate 520ms cubic-bezier(.45,.05,.15,1),box-shadow 200ms}
[dir=rtl] ${me}-screen{translate:calc(var(--at) * -100%)}
${me}-screen[data-front]{z-index:2;box-shadow:0 0 14px rgb(0 0 0/.22)}
/* Lattice only above and below the words, so no line ever crosses one. */
${me}-screen::before,${me}-screen::after{content:'';position:absolute;inset-inline:0;height:15px;background:linear-gradient(var(--wood),var(--wood)) 33.3% 0/1.5px 100% no-repeat,linear-gradient(var(--wood),var(--wood)) 66.7% 0/1.5px 100% no-repeat}
${me}-screen::before{top:0;border-block-end:1.5px solid var(--wood)}
${me}-screen::after{bottom:0;border-block-start:1.5px solid var(--wood)}
${me}-pull{position:absolute;inset-inline-end:5px;top:calc(50% - 9px);width:5px;height:18px;border-radius:3px;background:var(--wood)}
@media (prefers-reduced-motion:reduce){${me}-screen{transition:none}}
@media (forced-colors:active){${me}-screen{border-color:GrayText;background:none}${me}-row label:has(:checked){outline:2px solid Highlight;outline-offset:-4px}}
`;

export interface ShojiScreenSegmentProps extends Omit<ComponentProps<'fieldset'>, 'onChange' | 'defaultValue'> {
  /** The question the options answer. */
  legend: ReactNode;
  /** Two to four short choices, in order. */
  options: readonly { value: string; label: ReactNode }[];
  /** Chosen at the start. The first one when left out. */
  defaultValue?: string;
  /** Name of the radios in a form. */
  name?: string;
  /** Called with the new choice. */
  onValueChange?: (value: string) => void;
}

/**
 * A segmented control made of sliding paper screens. Every option but the
 * chosen one sits behind paper, and choosing slides one screen across.
 */
export function ShojiScreenSegment({ legend, options, defaultValue, name, onValueChange, className, ...props }: ShojiScreenSegmentProps) {
  const own = useId();
  const start = Math.max(0, options.findIndex((option) => option.value === defaultValue));
  const [{ chosen, screens, moved }, setState] = useState(() => ({ chosen: start, screens: options.map((_, index) => index).filter((index) => index !== start), moved: -1 }));

  const choose = (next: number): void => {
    // The screen in front of the new choice goes to close up the old one.
    const moving = screens.indexOf(next);
    setState({ chosen: next, screens: screens.map((at, index) => (index === moving ? chosen : at)), moved: moving });
    onValueChange?.(options[next]?.value ?? '');
  };

  return (
    <>
      <Style name="shoji-screen-segment">{css}</Style>
      <fieldset {...props} className={classes('sp sp-shoji-screen-segment', className)}>
        <legend>{legend}</legend>
        <div className="sp-shoji-screen-segment-frame">
          <div className="sp-shoji-screen-segment-row">
            {options.map((option, index) => (
              <label key={option.value}>
                <input type="radio" name={name ?? own} value={option.value} checked={chosen === index} onChange={() => choose(index)} />
                <span>{option.label}</span>
              </label>
            ))}
          </div>
          <span className="sp-shoji-screen-segment-track" aria-hidden="true">
            {screens.map((at, index) => (
              <span key={index} className="sp-shoji-screen-segment-screen" data-front={moved === index || undefined} style={vars({ '--at': at, '--n': options.length })}>
                <span className="sp-shoji-screen-segment-pull" />
              </span>
            ))}
          </span>
        </div>
      </fieldset>
    </>
  );
}
