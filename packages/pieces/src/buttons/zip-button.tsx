import type { ComponentProps, ReactNode } from 'react';
import { Style, classes } from '../kit/style.tsx';

const css = `
.sp-zip-button{--tooth:6px;--t:520ms;position:relative;display:inline-flex;align-items:center;justify-content:center;min-height:48px;padding:0 28px 12px;border-radius:10px;background:var(--sp-ink);color:var(--sp-paper);font-weight:600;overflow:clip;transition:scale var(--sp-press)}
.sp-zip-button:active{scale:.97}
.sp-zip-button-teeth{position:absolute;inset-inline:0;bottom:0;height:14px;background:var(--sp-paper)}
.sp-zip-button-teeth::before,.sp-zip-button-teeth::after{content:'';position:absolute;inset-inline:0;height:4px;background:repeating-linear-gradient(90deg,var(--sp-ink) 0 3px,transparent 3px var(--tooth))}
.sp-zip-button-teeth::before{top:0}
.sp-zip-button-teeth::after{bottom:0;background-position-x:3px}
.sp-zip-button-shut{position:absolute;inset:0;background:var(--sp-ink);clip-path:inset(0 100% 0 0);transition:clip-path var(--t) var(--sp-both)}
.sp-zip-button-shut::before{content:'';position:absolute;inset-inline:0;top:5px;height:4px;background:repeating-linear-gradient(90deg,var(--sp-paper) 0 1px,transparent 1px 3px);opacity:.55}
.sp-zip-button-pull{position:absolute;z-index:1;bottom:1px;inset-inline-start:0;width:100%;height:12px;translate:3px 0;transition:translate var(--t) var(--sp-both)}
.sp-zip-button-pull::before{content:'';position:absolute;inset-inline-start:0;top:0;width:14px;height:12px;border-radius:3px 6px 6px 3px;background:var(--sp-tone)}
.sp-zip-button:is(:hover,:focus-visible) .sp-zip-button-shut{clip-path:inset(0)}
.sp-zip-button:is(:hover,:focus-visible) .sp-zip-button-pull{translate:calc(100% - 17px) 0}
[dir=rtl] .sp-zip-button-shut{clip-path:inset(0 0 0 100%)}
[dir=rtl] .sp-zip-button-pull{translate:-3px 0}
[dir=rtl] .sp-zip-button-pull::before{border-radius:6px 3px 3px 6px}
[dir=rtl] .sp-zip-button:is(:hover,:focus-visible) .sp-zip-button-pull{translate:calc(-100% + 17px) 0}
.sp-zip-button:not(:hover,:focus-visible){--t:300ms}
@media (prefers-reduced-motion:reduce){.sp-zip-button,.sp-zip-button-pull{transition:none}.sp-zip-button-shut{transition:none}}
`;

export interface ZipButtonProps extends ComponentProps<'button'> {
  /** What the button does, in a word or two. */
  children: ReactNode;
}

/** A button with an open zip along its lower edge. The slider runs across and closes it when you point at it. */
export function ZipButton({ className, children, type = 'button', ...props }: ZipButtonProps) {
  return (
    <>
      <Style name="zip-button">{css}</Style>
      <button {...props} type={type} className={classes('sp sp-zip-button', className)}>
        {children}
        <span className="sp-zip-button-teeth" aria-hidden="true">
          <span className="sp-zip-button-shut" />
          <span className="sp-zip-button-pull" />
        </span>
      </button>
    </>
  );
}
