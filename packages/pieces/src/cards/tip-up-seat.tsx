'use client';

import { useState, type ComponentProps, type ReactNode } from 'react';
import { Style, classes } from '../kit/style.tsx';

/** Up under its own weight: it gathers speed, hits the back, and hits it once more. */
const FALL_UP = 'linear(0,.03 6%,.12 12%,.27 18%,.48 24%,.75 30%,1 35%,.82 41%,.74 47%,.82 53%,1 61%,.92 68%,.9 71%,.92 74%,1 80%,1)';

const css = `
.sp-tip-up-seat{display:grid;justify-items:center;width:min(100%,268px);padding:18px 18px 20px;border-radius:18px;background:var(--sp-card);text-align:center}
.sp-tip-up-seat-text{font-size:13px;color:var(--sp-quiet)}
.sp-tip-up-seat-text strong{display:block;font-size:17px;color:var(--sp-ink)}
.sp-tip-up-seat-chair{--cloth:light-dark(oklch(.45 .15 25),oklch(.52 .16 25));--under:light-dark(oklch(.33 .1 25),oklch(.36 .11 25));position:relative;width:196px;height:188px;margin-top:10px;perspective:520px;perspective-origin:50% 10%}
.sp-tip-up-seat-back{position:absolute;top:6px;inset-inline-start:38px;width:120px;height:112px;border-radius:46px 46px 8px 8px;background:var(--cloth);box-shadow:inset 0 0 0 5px rgb(255 255 255/.1),inset 0 -20px 24px rgb(0 0 0/.25)}
.sp-tip-up-seat-plate{position:absolute;top:13px;inset-inline-start:45px;width:30px;height:19px;border-radius:5px;background:light-dark(oklch(.84 .1 90),oklch(.8 .1 90));color:#2a2010;font-size:12px;font-weight:700;line-height:19px}
.sp-tip-up-seat-arm{position:absolute;top:92px;width:22px;height:92px;border-radius:11px 11px 3px 3px;background:var(--sp-ink)}
.sp-tip-up-seat-arm::before{content:'';position:absolute;top:0;inset-inline:-4px;height:14px;border-radius:7px;background:var(--sp-edge)}
.sp-tip-up-seat-pan{position:absolute;z-index:1;top:44px;inset-inline-start:41px;width:114px;height:74px;transform-style:preserve-3d;transform-origin:50% 100%;transform:rotateX(0deg);transition:transform 950ms ${FALL_UP}}
.sp-tip-up-seat-under,.sp-tip-up-seat-top{position:absolute;inset:0;backface-visibility:hidden;border-radius:14px}
.sp-tip-up-seat-under{border-radius:24px 24px 8px 8px;background:var(--under);box-shadow:inset 0 0 0 6px rgb(0 0 0/.18),0 -2px 0 rgb(255 255 255/.25) inset}
.sp-tip-up-seat-top{transform:rotateX(180deg);display:grid;align-content:center;padding:4px 8px;background:var(--cloth);color:#fff;font-size:15px;font-weight:700;line-height:1.2;box-shadow:inset 0 0 0 5px rgb(255 255 255/.14),inset 0 -12px 14px rgb(0 0 0/.22);overflow:hidden}
.sp-tip-up-seat-top small{font-size:12px;font-weight:500}
.sp-tip-up-seat[data-reserved] .sp-tip-up-seat-pan{transform:rotateX(-138deg);transition:transform var(--sp-loose)}
.sp-tip-up-seat[data-cancelled] .sp-tip-up-seat-chair{animation:sp-tip-up-seat-bang 950ms linear}
@keyframes sp-tip-up-seat-bang{0%,34%{translate:0 0}35%{translate:0 -4px}38%{translate:0 2px}41%,60%{translate:0 0}61%{translate:0 -2.500px}64%{translate:0 1px}67%,100%{translate:0 0}}
.sp-tip-up-seat button{min-height:42px;margin-top:6px;padding:0 20px;border-radius:10px;background:var(--sp-ink);color:var(--sp-paper);font-weight:600;font-size:14px;transition:scale var(--sp-press)}
.sp-tip-up-seat button:active{scale:.96}
@media (prefers-reduced-motion:reduce){.sp-tip-up-seat .sp-tip-up-seat-pan,.sp-tip-up-seat button{transition:none}.sp-tip-up-seat[data-cancelled] .sp-tip-up-seat-chair{animation:none}}
@media (forced-colors:active){.sp-tip-up-seat-back,.sp-tip-up-seat-under,.sp-tip-up-seat-top{border:2px solid CanvasText}}
`;

export interface TipUpSeatProps extends Omit<ComponentProps<'div'>, 'title'> {
  /** What the place is for: a heading and a line under it. */
  children: ReactNode;
  /** Whose name goes on the seat. */
  name: string;
  /** The seat number on its brass plate. */
  seat?: string;
  /** Whether it starts out reserved. */
  defaultReserved?: boolean;
  /** Text of the button that takes the place. */
  reserve?: string;
  /** Text of the button that gives it back. */
  cancel?: string;
  /** Called when the place is taken or given back. */
  onReservedChange?: (reserved: boolean) => void;
}

/** A theatre seat on a card. Reserving folds it down with your name on it, cancelling lets it spring up and bang twice. */
export function TipUpSeat({ children, name, seat = '14', defaultReserved = false, reserve = 'Reserve this seat', cancel = 'Give it back', onReservedChange, className, ...props }: TipUpSeatProps) {
  const [reserved, setReserved] = useState(defaultReserved);
  const [touched, setTouched] = useState(false);
  return (
    <>
      <Style name="tip-up-seat">{css}</Style>
      <div {...props} className={classes('sp sp-tip-up-seat', className)} data-reserved={reserved || undefined} data-cancelled={(touched && !reserved) || undefined}>
        <div className="sp-tip-up-seat-text">{children}</div>
        <div className="sp-tip-up-seat-chair" aria-hidden="true">
          <span className="sp-tip-up-seat-back">
            <span className="sp-tip-up-seat-plate">{seat}</span>
          </span>
          <span className="sp-tip-up-seat-pan">
            <span className="sp-tip-up-seat-under" />
            <span className="sp-tip-up-seat-top">
              <span>{name}</span>
              <small>Seat {seat}</small>
            </span>
          </span>
          <span className="sp-tip-up-seat-arm" style={{ insetInlineStart: 14 }} />
          <span className="sp-tip-up-seat-arm" style={{ insetInlineEnd: 14 }} />
        </div>
        <span className="sp-sr" role="status">
          {reserved ? `Seat ${seat} is reserved for ${name}` : ''}
        </span>
        <button
          type="button"
          onClick={() => {
            setTouched(true);
            setReserved(!reserved);
            onReservedChange?.(!reserved);
          }}
        >
          {reserved ? cancel : reserve}
        </button>
      </div>
    </>
  );
}
