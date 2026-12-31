'use client';

import { useState, type ComponentProps } from 'react';
import { Style, classes } from '../kit/style.tsx';
import { vars } from '../kit/split.tsx';

const HIGH = 72;
const SQUARE = 68;
/** How the break runs across the bar, as offsets from the groove. */
const TEETH = [1, -5, 3, -2, 6, -4, 2, -1];

// lint-ok: physical - the bar is cut in one set of coordinates, so your square is always at the same end
const css = `
.sp-chocolate-snap-button{--choc:light-dark(oklch(.37 .072 48),oklch(.47 .085 50));--lit:color-mix(in oklab,var(--choc) 74%,#fff);--dim:color-mix(in oklab,var(--choc) 62%,#000);--cream:oklch(.95 .03 80);position:relative;display:block;height:${HIGH}px;color:var(--cream);font-size:18px;font-weight:700;transition:scale var(--sp-press);outline-offset:6px}
.sp-chocolate-snap-button:active{scale:.97}
.sp-chocolate-snap-button-piece{position:absolute;inset:0;border-radius:10px;background:var(--choc);box-shadow:inset 0 3px 0 var(--lit),inset 0 -5px 0 var(--dim)}
.sp-chocolate-snap-button-mine{transition:translate 200ms var(--sp-both),rotate 200ms var(--sp-both)}
.sp-chocolate-snap-button-square{position:absolute;top:8px;bottom:10px;width:${SQUARE - 16}px;left:calc(var(--i)*${SQUARE}px + 8px);display:grid;place-items:center;border-radius:6px;box-shadow:inset 0 2px 0 var(--lit),inset 0 -2px 0 var(--dim),0 0 0 2px var(--dim);font-size:15px;opacity:0;scale:1.12;transition:opacity 120ms,scale var(--sp-press)}
.sp-chocolate-snap-button-title{position:absolute;inset:0;display:grid;place-items:center;padding-bottom:3px;white-space:nowrap;transition:opacity 100ms 90ms,translate var(--sp-press) 90ms}
.sp-chocolate-snap-button:is(:hover,:focus-visible,[aria-pressed=true]) .sp-chocolate-snap-button-title{opacity:0;translate:0 -8px;transition:opacity 70ms,translate var(--sp-press)}
.sp-chocolate-snap-button[aria-pressed=true] .sp-chocolate-snap-button-whole{visibility:hidden}
.sp-chocolate-snap-button:is(:hover,:focus-visible,[aria-pressed=true]) .sp-chocolate-snap-button-square{opacity:1;scale:1;transition:opacity 120ms calc(var(--i)*55ms + 70ms),scale var(--sp-pop) calc(var(--i)*55ms + 70ms)}
/* A finger presses without having pointed first: the names must be there as the bar breaks. */
.sp-chocolate-snap-button[aria-pressed=true]:not(:hover) .sp-chocolate-snap-button-square{transition-delay:0s}
.sp-chocolate-snap-button-share{position:absolute;top:0;bottom:3px;width:${SQUARE}px;left:calc(var(--i)*${SQUARE}px);display:grid;place-content:center;justify-items:center;line-height:1.15;background:var(--choc);border-radius:6px;margin-block:8px 7px;box-shadow:inset 0 2px 0 var(--lit),inset 0 -2px 0 var(--dim),0 0 0 2px var(--dim);bottom:0;opacity:0;transition:opacity 100ms}
.sp-chocolate-snap-button-share small{font-size:12px;font-weight:600}
.sp-chocolate-snap-button[aria-pressed=true] .sp-chocolate-snap-button-mine{translate:7px 18px;rotate:10deg;transition:translate var(--sp-loose) 90ms,rotate var(--sp-loose) 90ms}
.sp-chocolate-snap-button[aria-pressed=true] .sp-chocolate-snap-button-mine{animation:sp-chocolate-snap-button-bend 130ms ease-in}
.sp-chocolate-snap-button[aria-pressed=true] .sp-chocolate-snap-button-share{opacity:1;transition-delay:90ms}
.sp-chocolate-snap-button-crumb{position:absolute;left:var(--from);top:${HIGH - 12}px;width:var(--size);height:var(--size);border-radius:1.5px;background:var(--choc);opacity:0}
.sp-chocolate-snap-button[aria-pressed=true] .sp-chocolate-snap-button-crumb{animation:sp-chocolate-snap-button-crumb 520ms cubic-bezier(.4,0,1,1) 90ms}
@keyframes sp-chocolate-snap-button-bend{70%{rotate:2.5deg}}
@keyframes sp-chocolate-snap-button-crumb{0%{opacity:1}100%{translate:var(--to) 34px;rotate:200deg;opacity:0}}
@media (prefers-reduced-motion:reduce){.sp-chocolate-snap-button,.sp-chocolate-snap-button-mine,.sp-chocolate-snap-button .sp-chocolate-snap-button-mine{transition:none;animation:none}.sp-chocolate-snap-button .sp-chocolate-snap-button-square,.sp-chocolate-snap-button .sp-chocolate-snap-button-title{transition:opacity 150ms;scale:1;translate:none}.sp-chocolate-snap-button .sp-chocolate-snap-button-crumb{animation:none}}
@media (forced-colors:active){.sp-chocolate-snap-button-piece,.sp-chocolate-snap-button-share,.sp-chocolate-snap-button-square{box-shadow:none;border:1px solid ButtonText}}
`;

export interface ChocolateSnapButtonProps extends Omit<ComponentProps<'button'>, 'children'> {
  /** What the button says while it is whole. Also its name. */
  label?: string;
  /** Who shares, two to four short names or initials. The last one is you. */
  people?: readonly string[];
  /** Your share, as it should be read, such as “€42”. */
  share: string;
  /** Said above your share. */
  you?: string;
  /** Called after each press with whether your square is off. */
  onSnap?: (snapped: boolean) => void;
}

/**
 * A split payment button made of chocolate. Point at it and it is scored into
 * one square per person. Press, and your square snaps off with your share on it.
 */
export function ChocolateSnapButton({ label = 'Split the bill', people = ['Maja', 'Aksel', 'Noor', 'You'], share, you = 'You pay', onSnap, onClick, className, style, type = 'button', ...props }: ChocolateSnapButtonProps) {
  const [snapped, setSnapped] = useState(false);
  const count = Math.max(2, Math.min(4, people.length));
  const wide = count * SQUARE;
  const cut = (count - 1) * SQUARE;
  const edge = TEETH.map((offset, index) => `${cut + offset}px ${(index / (TEETH.length - 1)) * HIGH}px`);
  const rest = `polygon(0 0,${edge.join()},0 100%)`;
  const mine = `polygon(${edge.join()},${wide}px 100%,${wide}px 0)`;

  return (
    <>
      <Style name="chocolate-snap-button">{css}</Style>
      <button
        {...props}
        type={type}
        className={classes('sp sp-chocolate-snap-button', className)}
        style={{ width: wide, ...style }}
        aria-label={snapped ? `${label}. ${you} ${share}` : label}
        aria-pressed={snapped}
        onClick={(event) => {
          onClick?.(event);
          setSnapped(!snapped);
          onSnap?.(!snapped);
        }}
      >
        {/* One slab under the two halves, so no hairline shows before the break. */}
        <span className="sp-chocolate-snap-button-piece sp-chocolate-snap-button-whole" />
        <span className="sp-chocolate-snap-button-piece" style={{ clipPath: rest }} />
        {people.slice(0, count - 1).map((name, index) => (
          <span key={name} className="sp-chocolate-snap-button-square" style={vars({ '--i': index })}>
            {name}
          </span>
        ))}
        <span className="sp-chocolate-snap-button-mine" style={{ position: 'absolute', inset: 0, transformOrigin: `${cut}px 100%` }}>
          <span className="sp-chocolate-snap-button-piece" style={{ clipPath: mine }} />
          <span className="sp-chocolate-snap-button-square" style={vars({ '--i': count - 1 })}>
            {people[count - 1]}
          </span>
          <span className="sp-chocolate-snap-button-share" style={vars({ '--i': count - 1 })}>
            <small>{you}</small>
            {share}
          </span>
        </span>
        {[-6, 3, 9].map((spread, index) => (
          <span key={spread} className="sp-chocolate-snap-button-crumb" style={vars({ '--from': `${cut + spread / 2}px`, '--to': `${spread * 2}px`, '--size': `${4 + index}px` })} />
        ))}
        <span className="sp-chocolate-snap-button-title">{label}</span>
      </button>
    </>
  );
}
