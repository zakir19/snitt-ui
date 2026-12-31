import type { ComponentProps, ReactNode } from 'react';
import { Style, classes } from '../kit/style.tsx';

// lint-ok: physical - one mark walks left and the other right, whatever the text direction
const STEPS = 7;
const STEP = 260;

/** One short step and a pause, seven times over. The marks and the banner share it, so their edges stay together. */
const gait = `linear(0,${Array.from({ length: STEPS }, (_, index) => `${((index + 1) / STEPS).toFixed(4)} ${(((index + 0.68) / STEPS) * 100).toFixed(2)}%,${((index + 1) / STEPS).toFixed(4)} ${(((index + 1) / STEPS) * 100).toFixed(2)}%`).join(',')})`;

const css = `
.sp-parting-quotes{--m:40px;--g:10px;position:relative;width:min(100%,440px);margin:0;display:grid;gap:18px}
.sp-parting-quotes-walk{position:relative;overflow:clip;overflow-clip-margin:14px}
.sp-parting-quotes-banner{margin:0 calc(var(--m) + var(--g));padding:20px 6px;border-block:3px solid var(--sp-ink);background:var(--sp-card);font-size:clamp(19px,5.4vw,27px);font-weight:650;line-height:1.3;letter-spacing:-.015em;text-align:center;text-wrap:balance;clip-path:inset(0);animation:sp-parting-quotes-unroll ${STEPS * STEP}ms 420ms ${gait} both}
.sp-parting-quotes-banner p{margin:0;animation:sp-parting-quotes-sag ${STEP}ms 420ms ${STEPS} ease-in-out}
.sp-parting-quotes-lane{position:absolute;inset:0;pointer-events:none;animation:sp-parting-quotes-left ${STEPS * STEP}ms 420ms ${gait} both}
.sp-parting-quotes-lane+.sp-parting-quotes-lane{animation-name:sp-parting-quotes-right}
.sp-parting-quotes-mark{position:absolute;left:0;top:calc(50% - 30px);width:var(--m);height:60px;padding-inline:2px;fill:var(--sp-tone);transform-origin:50% 100%;animation:sp-parting-quotes-waddle ${STEP * 2}ms 420ms ${STEPS / 2} ease-in-out,sp-parting-quotes-land var(--sp-loose) ${420 + STEPS * STEP}ms,sp-parting-quotes-show var(--sp-pop) both}
.sp-parting-quotes-lane+.sp-parting-quotes-lane .sp-parting-quotes-mark{left:auto;right:0;animation-name:sp-parting-quotes-waddle-other,sp-parting-quotes-land,sp-parting-quotes-show}
.sp-parting-quotes-by{color:var(--sp-quiet);font-size:15px;text-align:center;animation:sp-parting-quotes-show 500ms ${420 + STEPS * STEP}ms both}
@keyframes sp-parting-quotes-unroll{from{clip-path:inset(0 50%)}to{clip-path:inset(0)}}
@keyframes sp-parting-quotes-left{from{translate:calc(50% - var(--m) - var(--g)) 0}}
@keyframes sp-parting-quotes-right{from{translate:calc(var(--m) + var(--g) - 50%) 0}}
@keyframes sp-parting-quotes-waddle{0%,50%,100%{rotate:0deg;translate:0 0}25%{rotate:-9deg;translate:0 -9px}75%{rotate:9deg;translate:0 -3px}}
@keyframes sp-parting-quotes-waddle-other{0%,50%,100%{rotate:0deg;translate:0 0}25%{rotate:9deg;translate:0 -3px}75%{rotate:-9deg;translate:0 -9px}}
@keyframes sp-parting-quotes-land{30%{scale:1.16 .82}60%{scale:.95 1.07}}
@keyframes sp-parting-quotes-sag{50%{translate:0 2.5px}}
@keyframes sp-parting-quotes-show{from{opacity:0}}
@media (prefers-reduced-motion:reduce){.sp-parting-quotes *{animation:none!important}.sp-parting-quotes{animation:sp-parting-quotes-show 200ms}}
`;

export interface PartingQuotesProps extends ComponentProps<'figure'> {
  /** The quotation, without quote marks. */
  children: ReactNode;
  /** Who said it. */
  by?: ReactNode;
}

const COMMA = 'M9 30C4 30 1 26 1 20C1 11 7 4 16 1l2 4C12 8 9 12 9 15c5 0 9 3 9 8s-4 7-9 7Z';

/** Two quote marks start pressed together and walk apart in short steps, carrying the quotation open between them like a banner. */
export function PartingQuotes({ children, by, className, ...props }: PartingQuotesProps) {
  return (
    <>
      <Style name="parting-quotes">{css}</Style>
      <figure {...props} className={classes('sp sp-parting-quotes', className)}>
        <div className="sp-parting-quotes-walk">
          <blockquote className="sp-parting-quotes-banner">
            <p>{children}</p>
          </blockquote>
          {[0, 1].map((side) => (
            <span key={side} className="sp-parting-quotes-lane" aria-hidden="true">
              <svg className="sp-parting-quotes-mark" viewBox="0 0 40 32">
                {/* Turned half round, an opening mark is a closing one. */}
                <g transform={side ? 'rotate(180 20 16)' : undefined}>
                  <path d={COMMA} />
                  <path d={COMMA} transform="translate(21 0)" />
                </g>
              </svg>
            </span>
          ))}
        </div>
        {by && <figcaption className="sp-parting-quotes-by">{by}</figcaption>}
      </figure>
    </>
  );
}
