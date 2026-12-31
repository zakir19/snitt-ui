import type { ComponentProps, ReactNode } from 'react';
import { Style, classes } from '../kit/style.tsx';

const css = `
.sp-latch-switch{display:inline-flex;align-items:center;gap:12px;min-height:44px;font-weight:500}
.sp-latch-switch-plate{position:relative;flex:none;width:64px;height:30px;border-radius:8px;background:var(--sp-soft);border:1.5px solid var(--sp-edge);transition:background-color 160ms,border-color 160ms}
.sp-latch-switch input{position:absolute;inset:-9px -2px;opacity:0}
.sp-latch-switch-bolt{position:absolute;inset-block:4px;inset-inline-start:4px;width:30px;border-radius:4px;background:var(--sp-ink);transition:translate var(--sp-move),background-color 160ms}
.sp-latch-switch-bolt::after{content:'';position:absolute;inset-block:4px;inset-inline-end:7px;width:3px;border-radius:2px;background:var(--sp-paper);opacity:.8}
.sp-latch-switch-pin{position:absolute;inset-inline-start:calc(50% - 3px);top:-7px;width:6px;height:13px;border-radius:3px 3px 2px 2px;background:var(--sp-edge);transition:translate 340ms linear(0,700 28%,860 45%,620 62%,-90 78%,40 88%,1)}
.sp-latch-switch input:checked~.sp-latch-switch-bolt{translate:22px 0;background:var(--sp-on-tone)}
[dir=rtl] .sp-latch-switch input:checked~.sp-latch-switch-bolt{translate:-22px 0}
.sp-latch-switch input:checked~.sp-latch-switch-bolt::after{background:var(--sp-tone)}
.sp-latch-switch input:checked~.sp-latch-switch-pin{translate:0 -.01px}
.sp-latch-switch-plate:has(:checked){background:var(--sp-tone);border-color:var(--sp-tone)}
.sp-latch-switch-plate:has(:focus-visible){outline:2px solid var(--sp-ring);outline-offset:3px}
.sp-latch-switch:has(:disabled){opacity:.5}
@media (prefers-reduced-motion:reduce){.sp-latch-switch-bolt,.sp-latch-switch-pin{transition:background-color 160ms}}
@media (forced-colors:active){.sp-latch-switch-bolt{background:ButtonText}.sp-latch-switch-plate:has(:checked){background:Highlight}}
`;

export interface LatchSwitchProps extends Omit<ComponentProps<'input'>, 'type' | 'role'> {
  /** What it turns on. Stands beside it and is its name. */
  children: ReactNode;
}

/**
 * A switch like a sliding bolt. The bolt lifts the pin above it on its way,
 * and the pin drops back with a small bounce.
 */
export function LatchSwitch({ className, children, ...props }: LatchSwitchProps) {
  return (
    <>
      <Style name="latch-switch">{css}</Style>
      <label className={classes('sp sp-latch-switch', className)}>
        <span className="sp-latch-switch-plate">
          {/* The pin goes up and comes back in one transition: a hundredth of a pixel, multiplied by its easing. */}
          <input {...props} type="checkbox" role="switch" />
          <span className="sp-latch-switch-bolt" />
          <span className="sp-latch-switch-pin" />
        </span>
        {children}
      </label>
    </>
  );
}
