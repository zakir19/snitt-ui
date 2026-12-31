'use client';

import { useId, useRef, useState, type ComponentProps, type ReactNode } from 'react';
import { vars } from '../kit/split.tsx';
import { animate } from '../kit/spring.ts';
import { Style, classes } from '../kit/style.tsx';

/** The tide line: never level, a little different on each side. Drawn 220 wide and 110 high. */
const TIDE = 'M0 22C16 14 30 16 44 24S72 36 92 28S122 8 146 16S178 34 196 27S214 20 220 22V110H0Z';
const EDGE = TIDE.slice(0, TIDE.indexOf('V'));

const css = `
.sp-glaze-dip{position:relative;width:min(100%,292px);height:372px;overflow:clip}
.sp-glaze-dip-pots{display:flex;justify-content:center;gap:12px;border:0;margin:0;padding:4px 0 0}
.sp-glaze-dip-pot{position:relative;width:36px;height:36px;border-radius:50%;background:var(--glaze);border:3px solid var(--sp-card);box-shadow:0 0 0 1.5px var(--sp-line);transition:scale var(--sp-press),box-shadow 160ms}
.sp-glaze-dip-pot:active{scale:.9}
.sp-glaze-dip-pot input{position:absolute;inset:-6px;opacity:0;cursor:pointer}
.sp-glaze-dip-pot:has(:checked){box-shadow:0 0 0 2.5px var(--sp-ink);scale:1.1}
.sp-glaze-dip-pot:has(:focus-visible){outline:2px solid var(--sp-ring);outline-offset:5px}
.sp-glaze-dip-ware{position:absolute;z-index:1;top:54px;inset-inline-start:calc(50% - 110px);width:220px;height:232px}
.sp-glaze-dip-card{position:absolute;inset:0;border-radius:16px;background:var(--sp-card);overflow:clip;box-shadow:0 0 0 1px var(--sp-line)}
.sp-glaze-dip-head{position:absolute;inset-inline:16px;top:14px;display:grid;font-size:13px;color:var(--sp-quiet);text-align:start}
.sp-glaze-dip-head strong{font-size:17px;color:var(--sp-ink)}
.sp-glaze-dip-art{position:absolute;inset-inline-start:48px;bottom:34px;width:124px;height:104px}
.sp-glaze-dip-coat{position:absolute;inset-inline:0;bottom:0;width:220px;height:110px;fill:var(--glaze)}
.sp-glaze-dip-coat[data-wet]{animation:sp-glaze-dip-in 1ms 420ms both}
@keyframes sp-glaze-dip-in{from{visibility:hidden}to{visibility:visible}}
.sp-glaze-dip-drip{position:absolute;top:calc(100% - 3px);inset-inline-start:46px;width:11px;height:24px;border-radius:0 0 6px 6px;background:var(--glaze);transform-origin:50% 0;animation:sp-glaze-dip-run 1500ms cubic-bezier(.25,.6,.25,1) 1050ms both}
.sp-glaze-dip-drip::after{content:'';position:absolute;bottom:-1px;inset-inline-start:-2px;width:15px;height:15px;border-radius:50%;background:var(--glaze)}
@keyframes sp-glaze-dip-run{from{scale:1 0;translate:0 -6px}45%{scale:1 .62}60%{scale:1 .66}to{scale:1 1}}
.sp-glaze-dip-vat{position:absolute;z-index:2;top:314px;inset-inline:6px;height:58px;border-radius:6px 6px 26px 26px;background:var(--sp-soft);border:2px solid var(--sp-edge)}
.sp-glaze-dip-vat::before{content:'';position:absolute;inset-inline:5px;top:-3px;bottom:5px;border-radius:50% 50% 20px 20px/9px 9px 20px 20px;background:var(--glaze,var(--sp-line));transition:background-color 200ms}
.sp-glaze-dip-ripple{position:absolute;z-index:3;top:309px;inset-inline-start:calc(50% - 118px);width:236px;height:12px;border-radius:50%;border:2px solid var(--glaze);opacity:0;pointer-events:none}
.sp-glaze-dip-note{position:absolute;z-index:4;inset-inline:0;bottom:12px;text-align:center;font-size:13px;font-weight:600;color:var(--sp-ink)}
.sp-glaze-dip-note span{display:inline-block;padding:3px 12px;border-radius:99px;background:var(--sp-card)}
@media (prefers-reduced-motion:reduce){.sp-glaze-dip-coat[data-wet]{animation:sp-glaze-dip-fade 200ms both}.sp-glaze-dip-drip{animation:none}.sp-glaze-dip-pot{transition:none}}
@keyframes sp-glaze-dip-fade{from{opacity:0}}
@media (forced-colors:active){.sp-glaze-dip-pot:has(:checked){border-color:Highlight}}
`;

export interface Glaze {
  /** Its name, read out and written under the card. */
  name: string;
  /** Any CSS colour. */
  color: string;
}

export interface GlazeDipProps extends Omit<ComponentProps<'div'>, 'onChange'> {
  /** The name of the product and its price. */
  children: ReactNode;
  /** A line drawing of it, 124 by 104. It is drawn again in white where the glaze covers it. */
  art: ReactNode;
  /** The colours to choose from. */
  glazes: readonly Glaze[];
  /** Name of the group of colours. */
  label?: string;
  /** Called with the colour that was chosen. */
  onValueChange?: (name: string) => void;
}

/** A product card that is dipped bottom first into the colour you choose, and comes up glazed with one drip. */
export function GlazeDip({ children, art, glazes, label = 'Colour', onValueChange, className, ...props }: GlazeDipProps) {
  /** The last two dips: the old coat stays under the new one. */
  const [dips, setDips] = useState<readonly { glaze: Glaze; count: number }[]>([]);
  const ware = useRef<HTMLDivElement>(null);
  const ripple = useRef<HTMLSpanElement>(null);
  const last = dips.at(-1);
  const id = useId();

  const dip = (glaze: Glaze): void => {
    setDips((old) => [...old.slice(-1), { glaze, count: (old.at(-1)?.count ?? 0) + 1 }]);
    onValueChange?.(glaze.name);
    animate(
      ware.current,
      { translate: ['0 0', '0 -10px', '0 112px', '0 118px', '0 -7px', '0 0'], offset: [0, 0.1, 0.34, 0.48, 0.84, 1] },
      { duration: 1150, easing: 'cubic-bezier(.45,0,.35,1)' },
    );
    for (const delay of [300, 640]) animate(ripple.current, { scale: ['0.9 0.7', '1.16 1.7'], opacity: [0.9, 0] }, { duration: 420, easing: 'ease-out', delay });
  };

  const drawing = (color: string): ReactNode => (
    <g fill="none" stroke={color} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      {art}
    </g>
  );

  return (
    <>
      <Style name="glaze-dip">{css}</Style>
      <div {...props} className={classes('sp sp-glaze-dip', className)} style={{ ...vars({ '--glaze': last?.glaze.color }), ...props.style }}>
        <fieldset className="sp-glaze-dip-pots">
          <legend className="sp-sr">{label}</legend>
          {glazes.map((glaze) => (
            <label key={glaze.name} className="sp-glaze-dip-pot" style={vars({ '--glaze': glaze.color })}>
              <input type="radio" name={`${id}glaze`} checked={last?.glaze.name === glaze.name} onChange={() => dip(glaze)} />
              <span className="sp-sr">{glaze.name}</span>
            </label>
          ))}
        </fieldset>
        <div ref={ware} className="sp-glaze-dip-ware">
          <div className="sp-glaze-dip-card">
            <div className="sp-glaze-dip-head">{children}</div>
            <svg className="sp-glaze-dip-art" viewBox="0 0 124 104" aria-hidden="true">
              {drawing('var(--sp-ink)')}
            </svg>
            {dips.map(({ glaze, count }, index) => (
              <svg key={count} className="sp-glaze-dip-coat" data-wet={index === dips.length - 1 || undefined} style={vars({ '--glaze': glaze.color })} viewBox="0 0 220 110" preserveAspectRatio="none" aria-hidden="true">
                <path d={TIDE} />
                {/* Glaze pools at its edge and shines where it is thick. */}
                <path d={EDGE} fill="none" stroke="#000" strokeOpacity=".22" strokeWidth="6" />
                <path d="M14 52Q10 78 18 92M202 50Q208 70 205 84" fill="none" stroke="#fff" strokeOpacity=".55" strokeWidth="5" strokeLinecap="round" />
                {/* The drawing shows through, scratched in white. The offsets put it where it is on the card. */}
                <clipPath id={`${id}coat${count}`}>
                  <path d={TIDE} />
                </clipPath>
                <g clipPath={`url(#${id}coat${count})`}>
                  <g transform="translate(48 -28)">{drawing('#fff')}</g>
                </g>
              </svg>
            ))}
          </div>
          {last && <span key={last.count} className="sp-glaze-dip-drip" aria-hidden="true" />}
        </div>
        <span ref={ripple} className="sp-glaze-dip-ripple" aria-hidden="true" />
        <div className="sp-glaze-dip-vat" aria-hidden="true" />
        <p className="sp-glaze-dip-note" role="status">
          <span>{last ? last.glaze.name : 'Not glazed yet'}</span>
        </p>
      </div>
    </>
  );
}
