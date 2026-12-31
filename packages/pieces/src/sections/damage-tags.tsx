'use client';

import { useRef, useState, type ComponentProps, type ReactNode } from 'react';
import { useTween } from '../kit/chart.tsx';
import { formatNumber } from '../kit/scale.ts';
import { vars } from '../kit/split.tsx';
import { animate } from '../kit/spring.ts';
import { Style, classes } from '../kit/style.tsx';

const css = `
.sp-damage-tags{display:grid;gap:12px;width:min(100%,440px)}
.sp-damage-tags-thing{position:relative;aspect-ratio:10/9;border-radius:16px;background:var(--sp-card)}
.sp-damage-tags-thing>svg{position:absolute;inset:0;width:100%;height:100%}
.sp-damage-tags-spot{position:absolute;inset-inline-start:var(--x);top:var(--y);width:44px;height:44px;margin:-22px;display:grid;place-items:center;border-radius:50%}
.sp-damage-tags-spot::before{content:'';width:16px;height:16px;border-radius:50%;background:var(--sp-card);border:3.5px solid var(--sp-ink);transition:scale 120ms var(--sp-out),background-color 120ms}
.sp-damage-tags-spot:hover::before{scale:1.2}
.sp-damage-tags-spot[aria-pressed=true]::before{background:var(--sp-tone);border-color:var(--sp-tone)}
.sp-damage-tags-tag{position:absolute;z-index:1;inset-inline-start:var(--x);top:var(--y);width:0;pointer-events:none;transform-origin:0 0}
.sp-damage-tags-tag svg{position:absolute;left:-10px;top:-1px;width:20px;height:28px;overflow:visible;fill:none;stroke:var(--sp-ink);stroke-width:1.3}/* lint-ok: physical - the string hangs from the middle of the spot */
.sp-damage-tags-paper{position:absolute;top:20px;inset-inline-start:0;translate:-50% 0;display:grid;justify-items:center;padding:13px 10px 6px;background:light-dark(#fffaf0,#f3ead8);color:#1f1a12;font-size:13px;line-height:1.25;white-space:nowrap;clip-path:polygon(22% 0,78% 0,100% 11px,100% 100%,0 100%,0 11px)}
[dir=rtl] .sp-damage-tags-paper{translate:50% 0}
.sp-damage-tags-paper::before{content:'';position:absolute;top:5px;width:5px;height:5px;border-radius:50%;background:#1f1a12}
.sp-damage-tags-paper b{font-size:15px;font-variant-numeric:tabular-nums}
.sp-damage-tags-sum{display:flex;justify-content:space-between;align-items:baseline;gap:12px;padding:0 4px;font-weight:600}
.sp-damage-tags-sum strong{font-size:26px;letter-spacing:-.03em;font-variant-numeric:tabular-nums}
@media (prefers-reduced-motion:reduce){.sp-damage-tags-spot::before{transition:none}}
@media (forced-colors:active){.sp-damage-tags-thing,.sp-damage-tags-paper{border:1px solid}}
`;

export interface Damage {
  /** What is broken. */
  name: string;
  price: number;
  /** Where it is on the drawing, in percent. */
  x: number;
  y: number;
}

export interface DamageTagsProps extends Omit<ComponentProps<'div'>, 'children'> {
  /** What can be repaired, and where. */
  damages: readonly Damage[];
  /** The drawing: an svg that fills a box of 10 by 9. */
  children: ReactNode;
  /** What stands before the sum. */
  label?: string;
  /** The currency, as a code. */
  currency?: string;
}

/** A ticket on a string: let go at an angle, and slower with every swing. Outside of the component, so it swings when it is tied on and not at every change. */
const swing = (tag: HTMLElement | null): void => {
  animate(tag, { rotate: ['-58deg', '34deg', '-20deg', '11deg', '-5deg', '2deg', '0deg'], offset: [0, 0.22, 0.42, 0.6, 0.76, 0.9, 1] }, { duration: 1700, easing: 'ease-in-out' });
};

/** A price list you point at. Press what is broken and a ticket ties itself there, swings to rest, and goes on the bill. */
export function DamageTags({ damages, children, label = 'Repair', currency = 'SEK', className, ...props }: DamageTagsProps) {
  const [picked, setPicked] = useState<readonly string[]>([]);
  const root = useRef<HTMLDivElement>(null);
  const sum = damages.reduce((all, { name, price }) => all + (picked.includes(name) ? price : 0), 0);
  const [shown = sum] = useTween([sum], 'settle', undefined, root);
  const money = (value: number): string => formatNumber(value, { style: 'currency', currency, maximumFractionDigits: 0 }, 'en-SE');

  return (
    <>
      <Style name="damage-tags">{css}</Style>
      <div {...props} ref={root} className={classes('sp sp-damage-tags', className)}>
        <div className="sp-damage-tags-thing" dir="ltr">
          {children}
          {damages.map(({ name, price, x, y }) => {
            const isOn = picked.includes(name);
            return (
              <button
                key={name}
                type="button"
                className="sp-damage-tags-spot"
                aria-pressed={isOn}
                aria-label={`${name}, ${money(price)}`}
                style={vars({ '--x': `${x}%`, '--y': `${y}%` })}
                onClick={() => setPicked(isOn ? picked.filter((other) => other !== name) : [...picked, name])}
              />
            );
          })}
          {damages.map(({ name, price, x, y }) =>
            picked.includes(name) ? (
              <span key={name} ref={swing} className="sp-damage-tags-tag" aria-hidden="true" style={vars({ '--x': `${x}%`, '--y': `${y}%` })}>
                <svg viewBox="0 0 20 28">
                  <path d="M10 1C3 9 5 19 10 27C15 19 17 9 10 1" />
                </svg>
                <span className="sp-damage-tags-paper">
                  {name}
                  <b>{money(price)}</b>
                </span>
              </span>
            ) : null,
          )}
        </div>
        <p className="sp-damage-tags-sum">
          <span>{label}</span>
          <strong aria-hidden="true">{money(Math.round(shown))}</strong>
          <span className="sp-sr" role="status">
            {money(sum)}
          </span>
        </p>
      </div>
    </>
  );
}
