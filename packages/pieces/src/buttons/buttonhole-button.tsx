'use client';

import { useState, type ComponentProps, type ReactNode } from 'react';
import { Style, classes } from '../kit/style.tsx';

/** The thread around the slit: short stitches, longer across the two bar tacks at the ends. */
const STITCHES = Array.from({ length: 10 }, (_, row) => `M5 ${8.5 + row * 3}h3M12 ${8.5 + row * 3}h3`).join('');

const css = `
.sp-buttonhole-button{--d:1;position:relative;display:inline-block;min-width:280px;min-height:88px;padding:0 24px 40px;border:1.5px solid var(--sp-edge);border-radius:16px;overflow:clip;background:var(--sp-card);color:var(--sp-ink);font-size:17px;font-weight:650;transition:scale var(--sp-press)}
[dir=rtl] .sp-buttonhole-button{--d:-1}
.sp-buttonhole-button:active{scale:.98}
.sp-buttonhole-button-seam{position:absolute;inset:4px;border:1.5px dashed var(--sp-line);border-radius:11px;pointer-events:none}
.sp-buttonhole-button-thread{position:absolute;bottom:25px;inset-inline:30px 40px;height:2px;background:repeating-linear-gradient(90deg,var(--sp-tone) 0 7px,transparent 7px 12px);clip-path:inset(0 100% 0 0);transition:clip-path 260ms var(--sp-both)}
[dir=rtl] .sp-buttonhole-button-thread{clip-path:inset(0 0 0 100%)}
.sp-buttonhole-button-hole{position:absolute;bottom:4px;inset-inline-end:19px;width:20px;height:44px;fill:none;stroke:var(--sp-quiet);stroke-linecap:round}
.sp-buttonhole-button-slit{fill:var(--sp-ink);stroke:var(--sp-ink);stroke-linejoin:round;transform-box:fill-box;transform-origin:center}
.sp-buttonhole-button-lane{position:absolute;bottom:9px;inset-inline-start:13px;width:calc(100% - 54px);height:34px;pointer-events:none}
.sp-buttonhole-button-disc{position:absolute;inset-inline-start:0;top:0;width:34px;height:34px;border-radius:50%;background:radial-gradient(circle,transparent 0 11px,color-mix(in oklab,var(--sp-on-tone) 45%,var(--sp-tone)) 11.5px 12.5px,transparent 13px),var(--sp-tone);box-shadow:0 2px 0 color-mix(in oklab,var(--sp-tone) 55%,#000),0 4px 7px rgb(0 0 0/.18)}
.sp-buttonhole-button-disc svg{width:34px;height:34px;fill:var(--sp-card);stroke:var(--sp-on-tone);stroke-width:2;stroke-linecap:round}
.sp-buttonhole-button[aria-pressed=true] .sp-buttonhole-button-lane{translate:calc(var(--d)*100%) 0}
.sp-buttonhole-button[aria-pressed=true] .sp-buttonhole-button-disc{rotate:calc(var(--d)*360deg)}
.sp-buttonhole-button[aria-pressed=true] .sp-buttonhole-button-thread{clip-path:inset(0);transition:clip-path 330ms var(--sp-both)}
.sp-buttonhole-button[data-used][aria-pressed=true] .sp-buttonhole-button-lane{animation:sp-buttonhole-button-go 720ms both}
.sp-buttonhole-button[data-used][aria-pressed=true] .sp-buttonhole-button-disc{animation:sp-buttonhole-button-slip 720ms both}
.sp-buttonhole-button[data-used][aria-pressed=true] .sp-buttonhole-button-slit{animation:sp-buttonhole-button-part 720ms both}
.sp-buttonhole-button[data-used][aria-pressed=false] .sp-buttonhole-button-lane{animation:sp-buttonhole-button-back 480ms both}
.sp-buttonhole-button[data-used][aria-pressed=false] .sp-buttonhole-button-disc{animation:sp-buttonhole-button-out 480ms both}
.sp-buttonhole-button[data-used][aria-pressed=false] .sp-buttonhole-button-slit{animation:sp-buttonhole-button-unpart 480ms both}
@keyframes sp-buttonhole-button-go{0%{translate:0 0;animation-timing-function:cubic-bezier(.5,0,.6,1)}46%{translate:calc(var(--d)*(100% - 21px)) 0;animation-timing-function:cubic-bezier(.6,0,.9,.6)}62%,100%{translate:calc(var(--d)*100%) 0}}
@keyframes sp-buttonhole-button-slip{0%{rotate:0deg;scale:1;animation-timing-function:cubic-bezier(.5,0,.6,1)}44%{rotate:calc(var(--d)*360deg);scale:1}56%{rotate:calc(var(--d)*360deg);scale:.16 1.04}64%{rotate:calc(var(--d)*360deg);scale:.16 .72}78%{rotate:calc(var(--d)*372deg);scale:1.18}89%{rotate:calc(var(--d)*354deg);scale:.96}100%{rotate:calc(var(--d)*360deg);scale:1}}
@keyframes sp-buttonhole-button-part{0%,42%{scale:1}58%{scale:3 1}74%{scale:.7 1}100%{scale:1}}
@keyframes sp-buttonhole-button-back{0%{translate:calc(var(--d)*100%) 0}24%{translate:calc(var(--d)*100%) 0;animation-timing-function:cubic-bezier(.3,.1,.3,1)}100%{translate:0 0}}
@keyframes sp-buttonhole-button-out{0%{rotate:calc(var(--d)*360deg);scale:1}20%{rotate:calc(var(--d)*360deg);scale:.16 .8}36%{rotate:calc(var(--d)*340deg);scale:.3 1.04}52%{scale:1}100%{rotate:0deg;scale:1}}
@keyframes sp-buttonhole-button-unpart{0%{scale:1}22%{scale:3 1}50%{scale:.7 1}100%{scale:1}}
@media (prefers-reduced-motion:reduce){.sp-buttonhole-button,.sp-buttonhole-button-thread{transition:none}.sp-buttonhole-button .sp-buttonhole-button-lane,.sp-buttonhole-button .sp-buttonhole-button-disc,.sp-buttonhole-button .sp-buttonhole-button-slit{animation:none!important}}
@media (forced-colors:active){.sp-buttonhole-button-disc{border:3px solid ButtonText}.sp-buttonhole-button-hole,.sp-buttonhole-button-slit{stroke:ButtonText}}
`;

export interface ButtonholeButtonProps extends Omit<ComponentProps<'button'>, 'children' | 'value'> {
  /** What gets fastened, such as “Keep me posted”. It stays the same in both states. */
  children: ReactNode;
  /** Whether it starts fastened. */
  defaultPressed?: boolean;
  /** Called after each press with the new state. */
  onPressedChange?: (pressed: boolean) => void;
}

/**
 * A toggle with a sewn button. It rolls across, turns edge on, slips through the
 * buttonhole and stays fastened there. Pressing again works it back out.
 */
export function ButtonholeButton({ children, defaultPressed = false, onPressedChange, onClick, className, type = 'button', ...props }: ButtonholeButtonProps) {
  const [pressed, setPressed] = useState(defaultPressed);
  const [used, setUsed] = useState(false);
  return (
    <>
      <Style name="buttonhole-button">{css}</Style>
      <button
        {...props}
        type={type}
        className={classes('sp sp-buttonhole-button', className)}
        aria-pressed={pressed}
        data-used={used || undefined}
        onClick={(event) => {
          onClick?.(event);
          setUsed(true);
          setPressed(!pressed);
          onPressedChange?.(!pressed);
        }}
      >
        <span className="sp-buttonhole-button-seam" aria-hidden="true" />
        {children}
        <span className="sp-buttonhole-button-thread" aria-hidden="true" />
        <svg className="sp-buttonhole-button-hole" viewBox="0 0 20 44" aria-hidden="true">
          <path strokeWidth="1.4" d={STITCHES} />
          {/* The bar tacks that stop the slit from tearing further. */}
          <path strokeWidth="2.6" d="M5.5 4.5h9M5.5 39.5h9" />
          <path className="sp-buttonhole-button-slit" strokeWidth="1" d="M10 8q2.4 14 0 28q-2.4-14 0-28Z" />
        </svg>
        <span className="sp-buttonhole-button-lane" aria-hidden="true">
          <span className="sp-buttonhole-button-disc">
            <svg viewBox="0 0 34 34">
              <path fill="none" d="m13 13 8 8m0-8-8 8" />
              {[13, 21].map((x) => [13, 21].map((y) => <circle key={`${x}-${y}`} cx={x} cy={y} r="2.2" stroke="none" />))}
            </svg>
          </span>
        </span>
      </button>
    </>
  );
}
