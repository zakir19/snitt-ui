'use client';

import { useRef, useState, type ComponentProps, type ReactNode } from 'react';
import { Style, classes } from '../kit/style.tsx';

/** The ragged top of the damp: how far each spot is ahead of or behind the front, in percent. */
const FRONT = [2, -3, 1, -1, 4, -2, 2, -4, 1];
const damp = (level: number): string => `polygon(0 100%,${FRONT.map((offset, index) => `${index * 12.5}% ${level + offset}%`).join()},100% 100%)`;

const css = `
.sp-litmus-test-button{position:relative;display:block;width:240px;height:184px;color:var(--sp-ink)}
.sp-litmus-test-button-strip{position:absolute;inset-inline-start:34px;top:6px;width:38px;height:128px;overflow:clip;border:1.5px solid var(--sp-edge);border-radius:6px 6px 2px 2px;background:#f2ead8;translate:0 0;transition:translate var(--sp-move)}
.sp-litmus-test-button[data-state] .sp-litmus-test-button-strip{translate:0 24px}
.sp-litmus-test-button-damp,.sp-litmus-test-button-colour{position:absolute;inset:0;clip-path:${damp(106)}}
.sp-litmus-test-button-damp{background:#c9b794}
/* It starts just under the lip of the button, where the dipped paper goes out of sight. */
.sp-litmus-test-button[data-state] .sp-litmus-test-button-damp{clip-path:${damp(16)};animation:sp-litmus-test-button-climb 1550ms cubic-bezier(.3,.3,.4,1) 120ms backwards}
@keyframes sp-litmus-test-button-climb{from{clip-path:${damp(72)}}}
.sp-litmus-test-button[data-state=good] .sp-litmus-test-button-colour{clip-path:${damp(24)};background:var(--sp-good);transition:clip-path 620ms var(--sp-out)}
.sp-litmus-test-button[data-state=bad] .sp-litmus-test-button-colour{clip-path:${damp(24)};background:var(--sp-bad);transition:clip-path 620ms var(--sp-out)}
.sp-litmus-test-button button{position:absolute;inset-inline:8px;bottom:6px;height:58px;border:1px solid transparent;border-radius:14px;background:var(--sp-ink);color:var(--sp-paper);font-size:17px;font-weight:650;transition:scale var(--sp-press)}
.sp-litmus-test-button button:active{scale:.97}
.sp-litmus-test-button button::before{content:'';position:absolute;inset-inline-start:20px;top:-1px;width:50px;height:6px;border-radius:0 0 6px 6px;background:var(--sp-edge)}
.sp-litmus-test-button button[aria-disabled=true]{cursor:progress}
.sp-litmus-test-button-result{position:absolute;inset-inline-start:90px;inset-inline-end:0;top:52px;display:flex;align-items:center;gap:8px;font-size:18px;font-weight:700;line-height:1.2}
.sp-litmus-test-button-result span{display:flex;align-items:center;gap:7px}
.sp-litmus-test-button[data-state=wait] .sp-litmus-test-button-result{color:var(--sp-quiet);font-weight:500;font-size:15px}
.sp-litmus-test-button[data-state=good] .sp-litmus-test-button-result{color:var(--sp-good-ink)}
.sp-litmus-test-button[data-state=bad] .sp-litmus-test-button-result{color:var(--sp-bad-ink)}
.sp-litmus-test-button:is([data-state=good],[data-state=bad]) .sp-litmus-test-button-result span{animation:sp-litmus-test-button-stamp var(--sp-loose) 260ms both}
.sp-litmus-test-button-result svg{flex:none;width:22px;height:22px;fill:none;stroke:currentColor;stroke-width:3;stroke-linecap:round;stroke-linejoin:round}
@keyframes sp-litmus-test-button-stamp{from{opacity:0;scale:1.5;rotate:-7deg}}
@media (prefers-reduced-motion:reduce){.sp-litmus-test-button .sp-litmus-test-button-strip,.sp-litmus-test-button .sp-litmus-test-button-damp,.sp-litmus-test-button .sp-litmus-test-button-colour,.sp-litmus-test-button button{transition:none}.sp-litmus-test-button .sp-litmus-test-button-damp,.sp-litmus-test-button .sp-litmus-test-button-result span{animation:none}}
@media (forced-colors:active){.sp-litmus-test-button-damp{background:GrayText}.sp-litmus-test-button-colour{display:none}.sp-litmus-test-button button{border-color:ButtonText}}
`;

export interface LitmusTestButtonProps extends Omit<ComponentProps<'div'>, 'children'> {
  /** What the button says. */
  children: ReactNode;
  /** Runs the test. Resolve true when it worked. The paper keeps soaking until it has answered. */
  onTest?: () => Promise<boolean> | boolean;
  /** Said while the damp climbs. */
  testing?: string;
  /** Said when it worked. */
  passed?: string;
  /** Said when it did not. */
  failed?: string;
}

/**
 * A test button with litmus paper. Pressing dips the strip, damp climbs up it,
 * and then it turns a colour with the answer in words beside it.
 */
export function LitmusTestButton({ children, onTest, testing = 'Testing', passed = 'Connected', failed = 'No reply', className, ...props }: LitmusTestButtonProps) {
  const [state, setState] = useState<'wait' | 'good' | 'bad'>();
  const [strip, setStrip] = useState(0);
  const busy = useRef(false);

  const run = async (): Promise<void> => {
    if (busy.current) return;
    busy.current = true;
    if (state) {
      // A used strip is lifted out and a fresh one hangs there before the next dip.
      setState(undefined);
      setStrip((count) => count + 1);
      await new Promise((done) => setTimeout(done, 260));
    }
    setState('wait');
    // However quick the answer, the paper needs its time to soak.
    const [worked] = await Promise.all([
      Promise.resolve()
        .then(() => onTest?.() ?? true)
        .catch(() => false),
      new Promise((done) => setTimeout(done, 1700)),
    ]);
    setState(worked ? 'good' : 'bad');
    busy.current = false;
  };

  return (
    <>
      <Style name="litmus-test-button">{css}</Style>
      <div {...props} className={classes('sp sp-litmus-test-button', className)} data-state={state}>
        <span key={strip} className="sp-litmus-test-button-strip" aria-hidden="true">
          <span className="sp-litmus-test-button-damp" />
          <span className="sp-litmus-test-button-colour" />
        </span>
        <span className="sp-litmus-test-button-result" role="status">
          {state && (
            <span key={state}>
              {state !== 'wait' && (
                <svg viewBox="0 0 22 22" aria-hidden="true">
                  <path d={state === 'good' ? 'M4 12l5 5 9-11' : 'M5 5l12 12M17 5 5 17'} />
                </svg>
              )}
              {state === 'wait' ? testing : state === 'good' ? passed : failed}
            </span>
          )}
        </span>
        <button type="button" aria-disabled={state === 'wait'} onClick={run}>
          {children}
        </button>
      </div>
    </>
  );
}
