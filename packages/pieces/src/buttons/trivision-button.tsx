'use client';

import { useState, type ComponentProps } from 'react';
import { Style, classes } from '../kit/style.tsx';
import { vars } from '../kit/split.tsx';

const SLATS = 8;
const SLAT = 34;
const WIDE = SLATS * SLAT;
/** From the middle of a three sided slat to the middle of a face. */
const DEEP = +(SLAT / (2 * Math.sqrt(3))).toFixed(2);

const ANGLE = '--sp-trivision-button-a';

// lint-ok: physical - the slats are slices of one picture and count from the left
const css = `
@property ${ANGLE}{syntax:'<angle>';inherits:true;initial-value:0deg}
.sp-trivision-button{position:relative;display:block;width:${WIDE + 10}px;height:74px;padding:4px;border-radius:8px;background:var(--sp-soft);border:1px solid var(--sp-edge);font-size:21px;font-weight:750;transition:scale var(--sp-press)}
.sp-trivision-button:active{scale:.97}
.sp-trivision-button-row{display:flex;direction:ltr;height:100%;perspective:420px}
.sp-trivision-button-slat{position:relative;width:${SLAT}px;height:100%;transform-style:preserve-3d;transform:translateZ(-${DEEP}px) rotateY(var(${ANGLE}));${ANGLE}:calc(var(--turns)*-120deg);transition:${ANGLE} 620ms linear(0,.02 6%,.12 18%,.5 40%,.86 62%,1.06 78%,1.02 87%,.99 93%,1) calc(var(--i)*65ms)}
.sp-trivision-button-face{position:absolute;inset:0;overflow:clip;backface-visibility:hidden;transform:rotateY(calc(var(--face)*120deg)) translateZ(${DEEP}px);background:var(--sp-ink);color:var(--sp-paper)}
.sp-trivision-button-face::after{content:'';position:absolute;inset-block:0;right:0;width:1px;background:currentColor;opacity:.14}
.sp-trivision-button-face[data-news]{background:var(--sp-tone);color:var(--sp-on-tone)}
/* A face that turns away from the front loses the light, so each slat reads as a solid. */
.sp-trivision-button-face::before{content:'';position:absolute;inset:0;z-index:1;background:var(--sp-edge);opacity:calc(.9 - .9*cos(var(--face)*120deg + var(${ANGLE})))}
.sp-trivision-button-words::before{content:attr(data-words)}
.sp-trivision-button-words{position:absolute;top:0;bottom:0;left:calc(var(--i)*-${SLAT}px);width:${WIDE}px;display:grid;place-items:center;white-space:nowrap}
@media (prefers-reduced-motion:reduce){.sp-trivision-button,.sp-trivision-button-slat{transition:none}}
@media (forced-colors:active){.sp-trivision-button-face{forced-color-adjust:none;background:Canvas;color:CanvasText}.sp-trivision-button-face[data-news]{background:Highlight;color:HighlightText}}
`;

export interface TrivisionButtonProps extends Omit<ComponentProps<'button'>, 'children'> {
  /** The first message, which is what the button does. About twenty letters at most. */
  children: string;
  /** What the slats turn to show after a press. */
  message: string;
  /** Called after each press with whether the new message is showing. */
  onTurn?: (showing: boolean) => void;
}

/**
 * A button built like a turning billboard. Every press turns a row of three
 * sided slats, one after another, until the new words stand where the old were.
 */
export function TrivisionButton({ children, message, onTurn, onClick, className, type = 'button', ...props }: TrivisionButtonProps) {
  const [turns, setTurns] = useState(0);
  const showing = turns % 2 === 1;
  // The face in front and the one behind it are set. The third is out of sight and gets the next message.
  const faces = [0, 1, 2].map((face) => {
    const ahead = (((face - turns) % 3) + 3) % 3;
    const at = turns + (ahead === 2 ? -1 : ahead);
    return Math.abs(at % 2) === 1;
  });

  return (
    <>
      <Style name="trivision-button">{css}</Style>
      <button
        {...props}
        type={type}
        className={classes('sp sp-trivision-button', className)}
        aria-label={showing ? message : children}
        onClick={(event) => {
          onClick?.(event);
          setTurns(turns + 1);
          onTurn?.(!showing);
        }}
      >
        <span className="sp-trivision-button-row" aria-hidden="true" style={vars({ '--turns': turns })}>
          {Array.from({ length: SLATS }, (_, slat) => (
            <span key={slat} className="sp-trivision-button-slat" style={vars({ '--i': slat })}>
              {faces.map((news, face) => (
                <span key={face} className="sp-trivision-button-face" data-news={news || undefined} style={vars({ '--face': face })}>
                  {/* Drawn by CSS, so the slices are not read as the text of the button eight times over. */}
                  <span className="sp-trivision-button-words" data-words={news ? message : children} />
                </span>
              ))}
            </span>
          ))}
        </span>
      </button>
      <span role="status" className="sp-sr">
        {showing ? message : ''}
      </span>
    </>
  );
}
