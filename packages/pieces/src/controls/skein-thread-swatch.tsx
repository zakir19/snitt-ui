'use client';

import { useId, useState, type ComponentProps, type ReactNode } from 'react';
import { Style, classes } from '../kit/style.tsx';
import { vars } from '../kit/split.tsx';

const me = '.sp-skein-thread-swatch';

// lint-ok: physical - a drawing with fixed places, the same in both directions
const css = `
${me}{min-width:0;width:288px;margin:0;border:0;padding:0;text-align:center}
${me}-stage{position:relative;height:190px;direction:ltr}
${me} legend{width:100%;padding:0;font-size:22px;font-weight:700;line-height:32px}
${me} svg{position:absolute;inset:0;overflow:visible;pointer-events:none}
${me}-thread{fill:none;stroke:var(--yarn);stroke-width:2.500;stroke-linecap:round;stroke-linejoin:round;stroke-dasharray:1 2;stroke-dashoffset:1.02;opacity:0;transition:stroke-dashoffset 280ms ease-in,opacity 0s 280ms}
${me}-thread[data-on]{stroke-dashoffset:0;opacity:1;transition:stroke-dashoffset 800ms 180ms cubic-bezier(.4,0,.25,1),opacity 0s 180ms}
${me}-stage label{position:absolute;top:96px;width:64px;height:64px}
${me} input{position:absolute;inset:0;width:100%;height:100%;opacity:0}
${me}-ball{position:absolute;inset:11px;border-radius:50%;background:var(--yarn);overflow:hidden;transition:translate var(--sp-move),rotate var(--sp-move);pointer-events:none}
${me}-ball svg{width:100%;height:100%}
${me}-stage label[data-on] ${me}-ball{translate:0 -5px;rotate:150deg;transition:translate var(--sp-loose),rotate 800ms 100ms cubic-bezier(.3,0,.25,1)}
${me}-stage label::after{content:'';position:absolute;left:17px;bottom:2px;width:30px;height:5px;border-radius:50%;background:var(--sp-line)}
${me}-stage label:has(:focus-visible) ${me}-ball{outline:2px solid var(--sp-ring);outline-offset:3px}
${me}-name{display:block;font-size:14px;color:var(--sp-quiet)}
@media (prefers-reduced-motion:reduce){${me}-thread,${me}-thread[data-on],${me}-ball,${me}-stage label[data-on] ${me}-ball{transition:none}}
@media (forced-colors:active){${me}-thread{stroke:CanvasText}${me}-ball{border:2px solid CanvasText;forced-color-adjust:none}${me}-stage label[data-on] ${me}-ball{border-width:6px}}
`;

export interface SkeinThreadSwatchProps extends Omit<ComponentProps<'fieldset'>, 'onChange' | 'defaultValue'> {
  /** Name of the thing that comes in these colours. The thread loops under it. */
  product: ReactNode;
  /** Two to four colours. `color` is any CSS colour with 3:1 against the page. */
  colors: readonly { value: string; label: string; color: string }[];
  /** Chosen at the start. The first one when left out. */
  defaultValue?: string;
  /** Name of the radios in a form. */
  name?: string;
  /** Called with the new colour. */
  onValueChange?: (value: string) => void;
}

/** The thread from a ball to the name: up to one end, along under it, and round in a small loop at the other. */
function route(x: number): string {
  // A ball on the right side sends its thread the other way round: the same line, mirrored.
  const at = (value: number): number => (x > 144 ? 288 - value : value);
  return `M${x} 112C${x} 60 ${at(30)} 46 ${at(34)} 26C${at(36)} 14 ${at(48)} 12 ${at(60)} 14C${at(120)} 20 ${at(170)} 8 ${at(232)} 14C${at(258)} 17 ${at(262)} 0 ${at(248)} 1C${at(232)} 2 ${at(236)} 26 ${at(268)} 16`;
}

/**
 * Colour swatches as balls of yarn. The one you choose rolls a little and pays
 * out a thread that runs up to the product name and loops under it.
 */
export function SkeinThreadSwatch({ product, colors, defaultValue, name, onValueChange, className, ...props }: SkeinThreadSwatchProps) {
  const own = useId();
  const [value, setValue] = useState(defaultValue ?? colors[0]?.value);
  const place = (index: number): number => 144 + (index - (colors.length - 1) / 2) * 68;
  const chosen = colors.find((color) => color.value === value);

  return (
    <>
      <Style name="skein-thread-swatch">{css}</Style>
      <fieldset {...props} className={classes('sp sp-skein-thread-swatch', className)}>
        <legend>{product}</legend>
        <div className="sp-skein-thread-swatch-stage">
          <svg viewBox="0 0 288 190" width="288" height="190" aria-hidden="true">
            {colors.map((color, index) => (
              <path key={color.value} className="sp-skein-thread-swatch-thread" data-on={color.value === value || undefined} style={vars({ '--yarn': color.color })} d={route(place(index))} pathLength="1" />
            ))}
          </svg>
          {colors.map((color, index) => (
            <label key={color.value} data-on={color.value === value || undefined} style={{ left: place(index) - 32, ...vars({ '--yarn': color.color }) }}>
              <input
                type="radio"
                name={name ?? own}
                value={color.value}
                aria-label={color.label}
                checked={color.value === value}
                onChange={() => {
                  setValue(color.value);
                  onValueChange?.(color.value);
                }}
              />
              <span className="sp-skein-thread-swatch-ball" aria-hidden="true">
                <svg viewBox="0 0 42 42" fill="none" stroke="#fff" strokeOpacity=".5" strokeWidth="1.500">
                  <path d="M3 13Q22 8 33 37M8 6Q32 8 40 28M1 23Q15 20 22 42M18 1Q34 6 41 17" />
                  <path d="M38 12Q14 16 8 37M31 4Q8 12 2 29" />
                  <path d="M11 4Q24 22 39 30" strokeOpacity=".3" />
                </svg>
              </span>
            </label>
          ))}
        </div>
        <output className="sp-skein-thread-swatch-name">{chosen?.label}</output>
      </fieldset>
    </>
  );
}
