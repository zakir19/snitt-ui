import type { ComponentProps, ReactNode } from 'react';
import { Style, classes } from '../kit/style.tsx';

const me = '.sp-cork-stopper-check';
const on = 'input:checked~';

// lint-ok: physical - a bottle is the same from both sides
const css = `
${me}{--cork:light-dark(oklch(.74 .075 72),oklch(.7 .075 70));--pore:light-dark(oklch(.52 .07 60),oklch(.48 .06 55));position:relative;display:inline-flex;flex-direction:column;align-items:center;gap:10px;min-width:92px;text-align:center;font-size:14px;font-weight:500;line-height:1.3}
${me} input{position:absolute;z-index:1;inset:0;width:100%;height:100%;opacity:0}
${me} svg{overflow:visible;pointer-events:none}
${me}-glass{fill:var(--sp-tone-soft);fill-opacity:.55;stroke:var(--sp-ink);stroke-width:2.5;stroke-linejoin:round}
${me}-shine{stroke:var(--sp-card);stroke-width:4;stroke-linecap:round}
/* Out: it hops past where it will rest and drops back. In: it narrows first, then goes down. */
${me}-cork{translate:0 0;rotate:-13deg;transform-origin:46px 26px;transition:translate 560ms linear(0,.62 16%,1.34 32%,1.42 40%,1.1 56%,.9 70%,1.04 84%,1),rotate 560ms linear(0,-.3 20%,1.7 46%,.7 66%,1.15 84%,1)}
${me}-body{transform-origin:46px 26px;transition:scale 240ms}
${me} ${on}svg ${me}-cork{translate:0 32px;rotate:0deg;transition:translate 260ms 70ms cubic-bezier(.6,0,.9,.6),rotate 120ms}
${me} ${on}svg ${me}-body{scale:.82 1;transition:scale 100ms;animation:sp-cork-stopper-check-squash 300ms 330ms ease-out}
${me} input:active~svg ${me}-body{scale:1.06 .86}
${me}-puff{stroke:var(--sp-quiet);stroke-width:2;stroke-linecap:round;opacity:0;transform-origin:46px 42px}
${me} ${on}svg ${me}-puff{animation:sp-cork-stopper-check-puff 320ms 320ms ease-out}
${me} ${on}span{font-weight:700}
${me} input:focus-visible~svg ${me}-glass{stroke:var(--sp-ring);stroke-width:4}
@keyframes sp-cork-stopper-check-squash{35%{scale:.87 .9}70%{scale:.8 1.04}}
@keyframes sp-cork-stopper-check-puff{from{opacity:1;scale:.7}to{opacity:0;scale:1.3}}
@media (prefers-reduced-motion:reduce){${me}-cork,${me}-body,${me} ${on}svg ${me}-cork,${me} ${on}svg ${me}-body{transition:none}${me} ${on}svg ${me}-body,${me} ${on}svg ${me}-puff{animation:none}}
@media (forced-colors:active){${me}-glass{fill:Canvas;stroke:CanvasText}${me}-body{stroke:CanvasText;stroke-width:2}}
`;

export interface CorkStopperCheckProps extends Omit<ComponentProps<'input'>, 'type' | 'children'> {
  /** What gets added. Stands under the bottle and is its name. */
  children: ReactNode;
}

/**
 * A checkbox as a bottle and its cork. Ticking squeezes the cork into the neck
 * until it sits flush, and unticking pops it out again with a little hop.
 */
export function CorkStopperCheck({ children, className, ...props }: CorkStopperCheckProps) {
  return (
    <>
      <Style name="cork-stopper-check">{css}</Style>
      <label className={classes('sp sp-cork-stopper-check', className)}>
        <input {...props} type="checkbox" />
        <svg viewBox="0 0 92 132" width="92" height="132" fill="none" aria-hidden="true">
          <path className="sp-cork-stopper-check-glass" d="M31 45 H61 V52 H58 V76 C58 88 77 90 77 104 V121 Q77 129 69 129 H23 Q15 129 15 121 V104 C15 90 34 88 34 76 V52 H31 Z" />
          <path className="sp-cork-stopper-check-shine" d="M23 108V118" />
          <g className="sp-cork-stopper-check-cork">
            <g className="sp-cork-stopper-check-body">
              <path d="M32 14 Q32 11 36 11 H56 Q60 11 60 14 L57 40 Q56.500 42 54 42 H38 Q35.500 42 35 40 Z" fill="var(--cork)" />
              <path d="M39 18h3M50 22h4M42 30h5M52 34h2M37 36h3M47 16h2" stroke="var(--pore)" strokeWidth="2" strokeLinecap="round" />
            </g>
          </g>
          <path className="sp-cork-stopper-check-glass" d="M30 44 H62" />
          <g className="sp-cork-stopper-check-puff">
            <path d="M24 40l-10-4M25 33l-7-9M68 40l10-4M67 33l7-9" />
          </g>
        </svg>
        <span>{children}</span>
      </label>
    </>
  );
}
