import { useId, type ComponentProps, type ReactNode } from 'react';
import { Style, classes } from '../kit/style.tsx';
import { vars } from '../kit/split.tsx';

const LEAF = 42;
const A = '--sp-accordion-map-button-a';
const B = '--sp-accordion-map-button-b';
const C = '--sp-accordion-map-button-c';
const wide = (angle: string): string => `${LEAF}px*cos(var(${angle}))`;
const sag = (angle: string): string => `${LEAF}px*tan(sin(var(${angle}))*11deg)`;

const css = `
@property ${A}{syntax:'<angle>';inherits:true;initial-value:80deg}
@property ${B}{syntax:'<angle>';inherits:true;initial-value:80deg}
@property ${C}{syntax:'<angle>';inherits:true;initial-value:80deg}
.sp-accordion-map-button{--d:1;position:relative;display:inline-flex;align-items:center;justify-content:center;min-width:156px;min-height:60px;margin-inline-end:${LEAF * 3}px;padding:0 20px;white-space:nowrap;border-radius:12px;border-start-end-radius:0;border-end-end-radius:0;background:var(--sp-ink);color:var(--sp-paper);font-size:17px;font-weight:650;transition:${C} 180ms var(--sp-out),${B} 180ms var(--sp-out) 60ms,${A} 180ms var(--sp-out) 120ms,scale var(--sp-press)}
[dir=rtl] .sp-accordion-map-button{--d:-1;border-radius:12px;border-start-end-radius:0;border-end-end-radius:0}
.sp-accordion-map-button:active{scale:.98}
.sp-accordion-map-button:is(:hover,:focus-visible){${A}:0deg;${B}:0deg;${C}:0deg;transition:${A} 300ms var(--sp-out),${B} 320ms var(--sp-out) 110ms,${C} 340ms var(--sp-out) 220ms,scale var(--sp-press)}
.sp-accordion-map-button-map{position:absolute;inset-block:0;inset-inline-start:100%;width:${LEAF}px;color:var(--sp-ink);text-align:center}
.sp-accordion-map-button-leaf{position:absolute;inset:0;overflow:clip;background:var(--sp-card);border:solid var(--sp-edge);border-width:1.5px 0;transform-origin:0 0;scale:cos(var(--a)) 1;transform:skewY(calc(var(--d)*var(--way)*sin(var(--a))*11deg))}
[dir=rtl] .sp-accordion-map-button-leaf{transform-origin:100% 0}
.sp-accordion-map-button-leaf:nth-child(1){--a:var(${A});--way:1}
.sp-accordion-map-button-leaf:nth-child(2){--a:var(${B});--way:-1;translate:calc(var(--d)*${wide(A)}) calc(${sag(A)})}
.sp-accordion-map-button-leaf:nth-child(3){--a:var(${C});--way:1;translate:calc(var(--d)*(${wide(A)} + ${wide(B)})) calc(${sag(A)} - ${sag(B)});border-inline-end-width:1.5px;border-start-end-radius:8px;border-end-end-radius:8px}
.sp-accordion-map-button-leaf::after{content:'';position:absolute;inset:0;background:var(--sp-ink);opacity:calc(sin(var(--a))*var(--dark))}
.sp-accordion-map-button-leaf:nth-child(odd){--dark:.14}
.sp-accordion-map-button-leaf:nth-child(2){--dark:.42}
.sp-accordion-map-button-sheet{position:absolute;top:0;bottom:0;inset-inline-start:calc(var(--i)*-${LEAF}px);width:${LEAF * 3}px;display:flex;flex-direction:column;justify-content:center;padding-bottom:6px;line-height:1.2;white-space:nowrap}
.sp-accordion-map-button-sheet :is(small,b){opacity:calc(cos(var(--a))*3 - 1.4)}
.sp-accordion-map-button-sheet small{font-size:12px;font-weight:500;color:var(--sp-quiet)}
.sp-accordion-map-button-sheet b{font-size:15px;font-weight:700}
.sp-accordion-map-button-sheet i{position:absolute;bottom:5px;inset-inline:12px 18px;height:2px;background:repeating-linear-gradient(90deg,var(--sp-tone) 0 5px,transparent 5px 9px)}
.sp-accordion-map-button-sheet i::after{content:'';position:absolute;inset-inline-end:-8px;top:-3px;width:8px;height:8px;border-radius:50%;background:var(--sp-tone)}
@media (prefers-reduced-motion:reduce){.sp-accordion-map-button,.sp-accordion-map-button:is(:hover,:focus-visible){transition:none}}
@media (forced-colors:active){.sp-accordion-map-button{border:1px solid ButtonText}.sp-accordion-map-button-leaf{border-inline-width:1px}.sp-accordion-map-button-leaf::after{display:none}}
`;

export interface AccordionMapButtonProps extends ComponentProps<'button'> {
  /** What the button does. */
  children: ReactNode;
  /** The small word above the detail, such as “Arrives”. */
  caption?: string;
  /** What the folded panel opens into: a price or a delivery day. Keep it short. */
  detail: string;
}

/**
 * A button with a folded map at its end. Pointing at it opens the panel crease
 * by crease, and leaving folds it up again in the reverse order.
 */
export function AccordionMapButton({ children, caption = 'Arrives', detail, className, type = 'button', ...props }: AccordionMapButtonProps) {
  const id = useId();
  return (
    <>
      <Style name="accordion-map-button">{css}</Style>
      <button {...props} type={type} className={classes('sp sp-accordion-map-button', className)} aria-describedby={id}>
        {children}
        <span className="sp-accordion-map-button-map" aria-hidden="true">
          {[0, 1, 2].map((leaf) => (
            <span key={leaf} className="sp-accordion-map-button-leaf">
              <span className="sp-accordion-map-button-sheet" style={vars({ '--i': leaf })}>
                <small>{caption}</small>
                <b>{detail}</b>
                <i />
              </span>
            </span>
          ))}
        </span>
      </button>
      <span id={id} className="sp-sr">{`${caption} ${detail}`}</span>
    </>
  );
}
