import type { ComponentProps, ReactNode } from 'react';
import { Style, classes } from '../kit/style.tsx';

const css = `
.sp-semaphore-arm-button{position:relative;display:inline-flex;align-items:center;justify-content:center;min-width:272px;min-height:72px;padding-block:0;padding-inline:24px 116px;border:1px solid transparent;border-radius:14px;background:var(--sp-ink);color:var(--sp-paper);font-size:17px;font-weight:650;transition:background-color 150ms 150ms,color 150ms 150ms,scale var(--sp-press)}
.sp-semaphore-arm-button:active{scale:.98}
.sp-semaphore-arm-button svg{position:absolute;inset-inline-end:8px;top:-14px;overflow:visible}
[dir=rtl] .sp-semaphore-arm-button svg{scale:-1 1}
.sp-semaphore-arm-button-mast{fill:currentColor}
.sp-semaphore-arm-button-blade{fill:var(--sp-bad)}
.sp-semaphore-arm-button-band{fill:#fff}
.sp-semaphore-arm-button-spectacle{fill:currentColor}
.sp-semaphore-arm-button-lens{fill:var(--sp-bad);stroke:currentColor;stroke-width:2}
.sp-semaphore-arm-button-go{fill:var(--sp-good)}
.sp-semaphore-arm-button-glow{fill:#fff;opacity:.55}
.sp-semaphore-arm-button-arm{transform-origin:30px 36px;rotate:38deg;transition:rotate 900ms linear(0,.05 8%,.2 17%,.46 25%,.8 33%,1 38%,.87 46%,.84 50%,.88 55%,1 64%,.95 71%,.945 74%,1 82%,.985 89%,1)}
form:invalid .sp-semaphore-arm-button{background:var(--sp-soft);color:var(--sp-ink);transition-delay:0s}
form:invalid .sp-semaphore-arm-button-arm{rotate:0deg;transition:rotate var(--sp-pop)}
@media (prefers-reduced-motion:reduce){.sp-semaphore-arm-button,.sp-semaphore-arm-button-arm,form:invalid .sp-semaphore-arm-button-arm{transition:none}}
@media (forced-colors:active){.sp-semaphore-arm-button{border-color:ButtonText}.sp-semaphore-arm-button-blade{fill:CanvasText}.sp-semaphore-arm-button-band{fill:Canvas}}
`;

export interface SemaphoreArmButtonProps extends ComponentProps<'button'> {
  /** What the button does, in a word or two. */
  children: ReactNode;
}

/**
 * A submit button with a railway signal. While its form is missing something the
 * arm stands at stop, and when the form is complete it drops to clear. CSS only:
 * put it in any form with required fields. Pressing it early lets the browser say
 * what is missing.
 */
export function SemaphoreArmButton({ children, className, type = 'submit', ...props }: SemaphoreArmButtonProps) {
  return (
    <>
      <Style name="semaphore-arm-button">{css}</Style>
      <button {...props} type={type} className={classes('sp sp-semaphore-arm-button', className)}>
        {children}
        <svg width="104" height="88" viewBox="0 0 104 88" aria-hidden="true">
          <path className="sp-semaphore-arm-button-mast" d="M27 36h6v39h6v4H21v-4h6Z" />
          <circle className="sp-semaphore-arm-button-mast" cx="30" cy="22" r="4" />
          <path className="sp-semaphore-arm-button-mast" d="M28.500 24h3v12h-3Z" />
          <g className="sp-semaphore-arm-button-arm">
            {/* Two glasses on the short end. The green one comes round to the lamp as the arm drops. */}
            <path className="sp-semaphore-arm-button-spectacle" d="M30 30 12 29Q4 31 5 39L11 52Q17 56 23 52L30 42Z" />
            <circle className="sp-semaphore-arm-button-lens" cx="13" cy="36" r="6" />
            <circle className="sp-semaphore-arm-button-lens sp-semaphore-arm-button-go" cx="18" cy="48" r="6" />
            <path className="sp-semaphore-arm-button-blade" d="M27 30h67v12H27Z" />
            <path className="sp-semaphore-arm-button-band" d="M76 30h8v12h-8Z" />
          </g>
          <circle className="sp-semaphore-arm-button-glow" cx="13" cy="36" r="2.500" />
          <circle className="sp-semaphore-arm-button-mast" cx="30" cy="36" r="4.500" />
        </svg>
      </button>
    </>
  );
}
