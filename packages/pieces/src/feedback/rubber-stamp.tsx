'use client';

import { useId, useRef, useState, type ComponentProps, type ReactNode } from 'react';
import { animate } from '../kit/spring.ts';
import { Style, classes } from '../kit/style.tsx';

const css = `
.sp-rubber-stamp{position:relative;display:grid;gap:16px;width:min(100%,340px);padding:20px;border-radius:14px;background:var(--sp-card)}
.sp-rubber-stamp-button{justify-self:start;min-height:40px;padding:0 18px;border-radius:10px;background:var(--sp-tone);color:var(--sp-on-tone);font-weight:600;transition:opacity 150ms}
.sp-rubber-stamp-button[aria-disabled=true]{background:var(--sp-soft);color:var(--sp-ink)}
.sp-rubber-stamp-mark{position:absolute;inset-inline-end:18px;bottom:14px;padding:5px 14px 4px;border:4px solid;border-radius:9px;color:var(--sp-good-ink);font-size:26px;font-weight:800;line-height:1.1;rotate:-9deg;pointer-events:none}
.sp-rubber-stamp-mark:not([data-down]){visibility:hidden}
@media (prefers-reduced-motion:reduce){.sp-rubber-stamp-button{transition:none}}
`;

export interface RubberStampProps extends Omit<ComponentProps<'div'>, 'onClick'> {
  /** What gets stamped. */
  children: ReactNode;
  /** Text on the button. */
  action?: string;
  /** Text of the stamp. */
  mark?: string;
  /** Called when the stamp hits the paper. */
  onStamp?: () => void;
}

/** Approving something puts a real stamp on it: it falls, the paper gives way, and the ink is never quite even. */
export function RubberStamp({ children, action = 'Approve', mark = 'Approved', onStamp, className, ...props }: RubberStampProps) {
  const [done, setDone] = useState(false);
  const paper = useRef<HTMLDivElement>(null);
  const stamp = useRef<HTMLSpanElement>(null);
  const grain = useId();

  const press = (): void => {
    if (done) return;
    setDone(true);
    onStamp?.();
    animate(stamp.current, { scale: ['2.2', '0.94', '1'], opacity: [0, 1, 1], offset: [0, 0.7, 1] }, { duration: 260, easing: 'cubic-bezier(.5,0,.8,.6)' });
    animate(paper.current, { translate: ['0 0', '0 5px', '0 0'], rotate: ['0deg', '0.6deg', '0deg'] }, { spring: 'loose', delay: 170 });
  };

  return (
    <>
      <Style name="rubber-stamp">{css}</Style>
      <div {...props} ref={paper} className={classes('sp sp-rubber-stamp', className)}>
        {children}
        <button type="button" className="sp-rubber-stamp-button" aria-disabled={done} onClick={press}>
          {action}
        </button>
        <span role="status">
          <span ref={stamp} className="sp-rubber-stamp-mark" data-down={done || undefined} style={{ filter: `url(#${grain})` }}>
            {done ? mark : ' '}
          </span>
        </span>
        <svg width="0" height="0" aria-hidden="true" style={{ position: 'absolute' }}>
          <filter id={grain} x="-5%" y="-5%" width="110%" height="110%">
            <feTurbulence type="fractalNoise" baseFrequency="0.55" numOctaves="2" seed="4" />
            <feColorMatrix values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 -7 4.6" />
            <feComposite in="SourceGraphic" operator="in" />
          </filter>
        </svg>
      </div>
    </>
  );
}
