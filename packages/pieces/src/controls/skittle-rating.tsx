'use client';

import { useId, useState, type ComponentProps, type ReactNode } from 'react';
import { Style, classes } from '../kit/style.tsx';
import { vars } from '../kit/split.tsx';

const me = '.sp-skittle-rating';
const GAP = 48;
/** How long the ball takes from one pin to the next. */
const PACE = 90;
const PIN = 'M12 2C17 2 19 7 18 12C17 17 15 18 16 23C18 30 23 36 23 46C23 53 20 60 18 62H6C4 60 1 53 1 46C1 36 6 30 8 23C9 18 7 17 6 12C5 7 7 2 12 2Z';

// lint-ok: physical - the right to left case turns the whole alley around
const css = `
${me}{--maple:light-dark(oklch(.84 .065 80),oklch(.82 .065 80));--walnut:light-dark(oklch(.4 .065 50),oklch(.62 .08 55));min-width:0;width:288px;margin:0;border:0;padding:0}
${me} legend{margin-block-end:14px;padding:0;font-size:14px;font-weight:650}
${me}-lane{position:relative;height:126px;direction:ltr}
[dir=rtl] ${me}-lane{transform:scaleX(-1)}
[dir=rtl] ${me}-lane b,[dir=rtl] ${me}-lane output{transform:scaleX(-1)}
${me}-floor{position:absolute;inset-inline:0;top:66px;height:36px;border-radius:6px;background:var(--sp-soft)}
${me}-lane label{position:absolute;z-index:1;top:0;width:${GAP}px;height:126px}
/* A fallen pin lies across the foot of the next one, not behind it. */
${me}-lane label[data-down]{z-index:2}
${me} input{position:absolute;inset:0;width:100%;height:100%;opacity:0}
${me}-pin{position:absolute;left:12px;top:12px;overflow:visible;transform-origin:21px 62px;rotate:0deg;transition:rotate 380ms var(--wait) linear(0,-.1 30%,.4 55%,1 75%,.93 85%,1),scale 300ms var(--wait);pointer-events:none}
${me}-pin path:first-child{fill:var(--maple);stroke:var(--walnut);stroke-width:1.5}
${me}-pin path+path{stroke:var(--sp-bad);stroke-width:3.5}
${me}-lane label[data-down] ${me}-pin{rotate:95deg;scale:.76;transition:rotate 300ms var(--wait) linear(0,.08 25%,.45 55%,1 78%,.9 89%,1),scale 200ms var(--wait)}
${me}-lane b{position:absolute;bottom:0;left:9px;width:30px;border-radius:8px;text-align:center;font-size:14px;font-weight:600;line-height:24px;font-variant-numeric:tabular-nums;transition:background-color 160ms var(--wait),color 160ms var(--wait)}
${me}-lane label[data-down] b{background:var(--sp-ink);color:var(--sp-paper)}
${me}-lane label:has(:focus-visible) b{outline:2px solid var(--sp-ring);outline-offset:1px}
${me}-ball{position:absolute;z-index:2;left:0;top:75px;width:26px;height:26px;border-radius:50%;background:radial-gradient(circle at 34% 30%,rgb(255 255 255/.45) 0 3px,transparent 4px),var(--walnut);translate:var(--x) 0;pointer-events:none;transition:translate var(--time) cubic-bezier(.3,0,.55,1),rotate var(--time) cubic-bezier(.3,0,.55,1);rotate:var(--roll)}
${me}-ball::after{content:'';position:absolute;left:15px;top:12px;width:4px;height:4px;border-radius:50%;background:rgb(0 0 0/.55);box-shadow:-6px 4px rgb(0 0 0/.55)}
${me}-score{display:block;margin-block-start:10px;text-align:center;font-size:14px;color:var(--sp-quiet)}
@media (prefers-reduced-motion:reduce){${me}-pin,${me}-lane label[data-down] ${me}-pin,${me}-ball,${me}-lane b{transition:none}}
@media (forced-colors:active){${me}-pin path:first-child{fill:Canvas;stroke:CanvasText}${me}-ball{border:2px solid CanvasText;background:CanvasText;forced-color-adjust:none}${me}-lane label[data-down] b{outline:2px solid Highlight}}
`;

export interface SkittleRatingProps extends Omit<ComponentProps<'fieldset'>, 'onChange' | 'defaultValue'> {
  /** The question the score answers. */
  legend: ReactNode;
  /** How a score reads. `{score}` is replaced by the number. */
  scoreText?: string;
  /** Shown before anyone has scored. */
  emptyText?: string;
  /** Score at the start, 0 to 5. */
  defaultValue?: number;
  /** Name of the radios in a form. */
  name?: string;
  /** Called with the new score. */
  onValueChange?: (value: number) => void;
}

/**
 * A rating bowled at five skittles. The ball rolls along and knocks over as
 * many as you score, and a lower score stands pins up again.
 */
export function SkittleRating({ legend, scoreText = '{score} of 5', emptyText = 'Not rated yet', defaultValue = 0, name, onValueChange, className, ...props }: SkittleRatingProps) {
  const own = useId();
  const [{ value, before }, setState] = useState({ value: defaultValue, before: defaultValue });
  // The ball stops in front of the last pin it felled, or waits at the start.
  const x = value ? value * GAP - 13 : 0;
  const travel = Math.abs(value - before) * PACE + 140;

  return (
    <>
      <Style name="skittle-rating">{css}</Style>
      <fieldset {...props} className={classes('sp sp-skittle-rating', className)}>
        <legend>{legend}</legend>
        <div className="sp-skittle-rating-lane">
          <span className="sp-skittle-rating-floor" aria-hidden="true" />
          {[1, 2, 3, 4, 5].map((pin) => {
            // Falling, the pins go as the ball reaches them. Rising, the last one first.
            const wait = pin > Math.min(value, before) && pin <= Math.max(value, before) ? (value > before ? pin - before : before - pin) * PACE : 0;
            return (
              <label key={pin} data-down={pin <= value || undefined} style={{ left: 24 + (pin - 1) * GAP, ...vars({ '--wait': `${wait}ms` }) }}>
                <input
                  type="radio"
                  name={name ?? own}
                  value={pin}
                  aria-label={scoreText.replace('{score}', String(pin))}
                  checked={value === pin}
                  onChange={() => {
                    setState({ value: pin, before: value });
                    onValueChange?.(pin);
                  }}
                />
                <svg className="sp-skittle-rating-pin" viewBox="0 0 24 64" width="24" height="64" fill="none" aria-hidden="true">
                  <path d={PIN} />
                  <path d="M8 21H16" />
                </svg>
                <b aria-hidden="true">{pin}</b>
              </label>
            );
          })}
          <span className="sp-skittle-rating-ball" style={vars({ '--x': `${x}px`, '--roll': `${Math.round((x / 13) * 57.3)}deg`, '--time': `${travel}ms` })} aria-hidden="true" />
        </div>
        <output className="sp-skittle-rating-score" dir="auto">
          {value ? scoreText.replace('{score}', String(value)) : emptyText}
        </output>
      </fieldset>
    </>
  );
}
