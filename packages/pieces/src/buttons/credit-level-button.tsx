'use client';

import { useState, type ComponentProps, type ReactNode } from 'react';
import { Style, classes } from '../kit/style.tsx';
import { vars } from '../kit/split.tsx';

// lint-ok: physical - a wave runs across the barrel, with no start or end
const css = `
.sp-credit-level-button{position:relative;display:flex;align-items:center;gap:14px;width:292px;height:112px;padding:10px;border:1.5px solid var(--sp-edge);border-radius:18px;background:var(--sp-card);color:var(--sp-ink);font-size:17px;font-weight:650;line-height:1.3;text-align:start;transition:scale var(--sp-press)}
.sp-credit-level-button-barrel{position:relative;isolation:isolate;flex:none;width:76px;height:90px;overflow:clip;border:2px solid var(--sp-ink);border-top-width:0;border-radius:4px 4px 18px 18px;background:var(--sp-paper)}
.sp-credit-level-button:active:not([aria-disabled=true]){scale:.97}
.sp-credit-level-button small{font-size:14px;font-weight:500;font-variant-numeric:tabular-nums}
.sp-credit-level-button-water,.sp-credit-level-button-ghost{position:absolute;inset:0;translate:0 calc((1 - var(--level))*100%);pointer-events:none}
.sp-credit-level-button-water{background:color-mix(in oklab,var(--sp-tone) 34%,var(--sp-card));transition:translate 900ms linear(0,.1 10%,.4 24%,.78 42%,1.04 58%,1.07 68%,1 80%,.98 90%,1)}
.sp-credit-level-button-wave{position:absolute;left:-72px;top:-7px;width:432px;height:8px;fill:color-mix(in oklab,var(--sp-tone) 34%,var(--sp-card));stroke:var(--sp-tone);stroke-width:2}
.sp-credit-level-button-slosh{position:absolute;inset:0}
.sp-credit-level-button-slosh[data-drained]{animation:sp-credit-level-button-slosh 1400ms ease-out}
.sp-credit-level-button-slosh[data-drained] .sp-credit-level-button-wave{animation:sp-credit-level-button-run 1400ms cubic-bezier(.2,.6,.3,1)}
.sp-credit-level-button-ghost{border-top:2px dashed var(--sp-tone);opacity:0;translate:0 calc((1 - var(--level))*100%);transition:translate var(--sp-move),opacity 150ms}
.sp-credit-level-button-mark{position:absolute;inset-inline-end:0;bottom:calc(var(--at)*100%);width:12px;height:2px;background:var(--sp-ink);opacity:.45}
.sp-credit-level-button:is(:hover,:focus-visible):not([aria-disabled=true]) .sp-credit-level-button-ghost{opacity:1;translate:0 calc((1 - var(--after))*100%)}
.sp-credit-level-button-words,.sp-credit-level-button-lines{display:grid}
.sp-credit-level-button-lines small{grid-area:1/1;transition:opacity 140ms,translate var(--sp-press)}
.sp-credit-level-button-lines small+small{opacity:0;translate:0 6px}
.sp-credit-level-button:is(:hover,:focus-visible):not([aria-disabled=true]) .sp-credit-level-button-lines small{opacity:0;translate:0 -6px}
.sp-credit-level-button:is(:hover,:focus-visible):not([aria-disabled=true]) .sp-credit-level-button-lines small+small{opacity:1;translate:0 0;transition-delay:80ms}
.sp-credit-level-button[aria-disabled=true]{cursor:not-allowed}
@keyframes sp-credit-level-button-slosh{15%{rotate:-4deg}35%{rotate:3deg}55%{rotate:-2deg}75%{rotate:1deg}}
@keyframes sp-credit-level-button-run{from{translate:-72px 0}}
@media (prefers-reduced-motion:reduce){.sp-credit-level-button,.sp-credit-level-button-water,.sp-credit-level-button-ghost,.sp-credit-level-button-lines small{transition:opacity 150ms!important}.sp-credit-level-button .sp-credit-level-button-slosh,.sp-credit-level-button .sp-credit-level-button-wave{animation:none}}
@media (forced-colors:active){.sp-credit-level-button-water{border-top:3px solid CanvasText}}
`;

/** Twelve waves, 36 pixels each, closed downwards so the water below has a surface. */
const WAVE = `M0 6q9-5 18 0${'t18 0'.repeat(23)}V10H0Z`;

export interface CreditLevelButtonProps extends Omit<ComponentProps<'button'>, 'children'> {
  /** What a press does, such as “Write description”. */
  children: ReactNode;
  /** Credits left, when you keep the balance yourself. */
  credits?: number;
  /** Credits left at the start, when the button keeps count. */
  defaultCredits?: number;
  /** A full barrel. */
  total?: number;
  /** What one press costs. */
  cost?: number;
  /** Called with what is left after a press. */
  onSpend?: (left: number) => void;
}

/**
 * A button that is also the gauge of what it costs. The water inside is the
 * credit left. Pointing shows where it will fall to, and pressing drains it there.
 */
export function CreditLevelButton({ children, credits: held, defaultCredits = 150, total = 200, cost = 40, onSpend, onClick, className, type = 'button', ...props }: CreditLevelButtonProps) {
  const [own, setOwn] = useState(defaultCredits);
  const credits = held ?? own;
  const enough = credits >= cost;
  // The surface never goes quite out of sight at the top or the bottom.
  const level = (value: number): number => 0.06 + Math.max(0, Math.min(1, value / total)) * 0.82;
  // The water only sloshes once it has moved.
  const [spent, setSpent] = useState(false);

  return (
    <>
      <Style name="credit-level-button">{css}</Style>
      <button
        {...props}
        type={type}
        className={classes('sp sp-credit-level-button', className)}
        aria-disabled={!enough}
        style={{ ...props.style, ...vars({ '--level': level(credits), '--after': level(credits - cost) }) }}
        onClick={(event) => {
          if (!enough) {
            event.preventDefault();
            return;
          }
          onClick?.(event);
          setSpent(true);
          setOwn(credits - cost);
          onSpend?.(credits - cost);
        }}
      >
        <span className="sp-credit-level-button-barrel" aria-hidden="true">
          <span className="sp-credit-level-button-water">
            <span key={credits} className="sp-credit-level-button-slosh" data-drained={spent || undefined}>
              <svg className="sp-credit-level-button-wave" viewBox="0 0 432 8">
                <path d={WAVE} />
              </svg>
            </span>
          </span>
          <span className="sp-credit-level-button-ghost" />
          {Array.from({ length: Math.max(0, Math.ceil(total / cost) - 1) }, (_, index) => (
            <span key={index} className="sp-credit-level-button-mark" style={vars({ '--at': level((index + 1) * cost) })} />
          ))}
        </span>
        <span className="sp-credit-level-button-words">
          {children}
          <span className="sp-credit-level-button-lines">
            <small dir="auto">{enough ? `${credits} of ${total} credits` : `${credits} left, not enough`}</small>
            <small dir="auto">{`Costs ${cost}, leaves ${Math.max(0, credits - cost)}`}</small>
          </span>
        </span>
      </button>
    </>
  );
}
