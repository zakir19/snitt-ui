'use client';

import { useRef, useState, type ComponentProps, type KeyboardEvent, type PointerEvent } from 'react';
import { vars } from '../kit/split.tsx';
import { Style, classes } from '../kit/style.tsx';

const PITCH = 52;

const css = `
.sp-checkout-divider-groups{display:grid;gap:12px;width:min(100%,340px)}
.sp-checkout-divider-groups-belt{position:relative;padding:8px 8px 2px;border-radius:14px;background:var(--sp-soft)}
.sp-checkout-divider-groups-row{display:flex;align-items:center;justify-content:space-between;gap:12px;height:46px;margin-bottom:6px;padding:0 14px;border-radius:8px;background:var(--sp-card);font-size:14px;translate:0 0;transition:translate var(--sp-press);transition-delay:calc(var(--d)*38ms)}
.sp-checkout-divider-groups-row[data-behind]{translate:0 ${PITCH}px}
.sp-checkout-divider-groups-row span+span{color:var(--sp-quiet);font-variant-numeric:tabular-nums}
.sp-checkout-divider-groups-slot{height:${PITCH}px}
.sp-checkout-divider-groups-bar{position:absolute;inset-inline:0;top:8px;display:flex;align-items:center;justify-content:center;gap:10px;height:40px;margin-top:3px;border-radius:7px;background:var(--sp-tone);color:var(--sp-on-tone);font-size:14px;font-weight:700;cursor:grab;touch-action:none;user-select:none;box-shadow:inset 0 9px 0 color-mix(in oklab,#fff 16%,transparent),0 3px 8px -4px color-mix(in oklab,#000 50%,transparent);translate:0 calc(var(--at)*${PITCH}px);transition:translate var(--sp-loose),scale var(--sp-press),box-shadow 160ms}
/* Seen from the end, the bar is a triangle: that is what makes it a divider and not a button. */
.sp-checkout-divider-groups-bar::before,.sp-checkout-divider-groups-bar::after{content:'';position:absolute;top:11px;width:18px;height:18px;background:var(--sp-on-tone);opacity:.85;clip-path:polygon(50% 8%,100% 92%,0 92%)}
.sp-checkout-divider-groups-bar::before{inset-inline-start:12px}
.sp-checkout-divider-groups-bar::after{inset-inline-end:12px}
.sp-checkout-divider-groups-bar[data-held]{cursor:grabbing;scale:1.04;transition:scale var(--sp-press),box-shadow 160ms;box-shadow:inset 0 9px 0 color-mix(in oklab,#fff 16%,transparent),0 14px 20px -8px color-mix(in oklab,#000 55%,transparent)}
.sp-checkout-divider-groups-sums{display:flex;justify-content:space-between;gap:12px;font-size:14px;font-variant-numeric:tabular-nums}
.sp-checkout-divider-groups-sums b{display:block;font-size:22px}
.sp-checkout-divider-groups-sums>span:last-child{text-align:end}
.sp-checkout-divider-groups-sums span span{color:var(--sp-quiet)}
@media (prefers-reduced-motion:reduce){.sp-checkout-divider-groups-row,.sp-checkout-divider-groups-bar{transition:none}}
@media (forced-colors:active){.sp-checkout-divider-groups-bar,.sp-checkout-divider-groups-row{border:2px solid ButtonText}}
`;

export interface CheckoutDividerGroupsProps extends Omit<ComponentProps<'div'>, 'children'> {
  /** The queue, first in front. */
  items: readonly { name: string; price: number }[];
  /** Text on the divider. */
  label?: string;
  /** Names the two totals. */
  totals?: readonly [string, string];
  /** Written before an amount. */
  currency?: string;
  /** Called with how many rows are left in the first group. */
  onSplit?: (count: number) => void;
}

/**
 * A queue with a checkout divider. Lay the bar between two rows and everything
 * behind it backs up a space and becomes the next order.
 */
export function CheckoutDividerGroups({ items, label = 'Next order', totals = ['This order', 'Next order'], currency = '€', onSplit, className, ...props }: CheckoutDividerGroupsProps) {
  const end = items.length;
  const [at, setAt] = useState(end);
  const [held, setHeld] = useState(false);
  const grip = useRef({ y: 0, from: 0, pitch: PITCH });
  const bar = useRef<HTMLDivElement>(null);
  const sum = (from: number, to: number) => `${currency}${items.slice(from, to).reduce((total, { price }) => total + price, 0)}`;

  const put = (next: number) => {
    const whole = Math.min(end, Math.max(1, next));
    if (whole !== at) onSplit?.(whole);
    setAt(whole);
  };
  const down = (event: PointerEvent<HTMLDivElement>) => {
    event.currentTarget.setPointerCapture(event.pointerId);
    // The piece may be shown scaled: measure one row as the finger sees it.
    const { offsetHeight } = event.currentTarget;
    grip.current = { y: event.clientY, from: at, pitch: (PITCH * event.currentTarget.getBoundingClientRect().height) / (offsetHeight || 1) };
    setHeld(true);
  };
  const move = (event: PointerEvent<HTMLDivElement>) => {
    if (!held) return;
    // The bar stays under the finger, the queue makes room at the nearest gap.
    const y = Math.min(end, Math.max(0.6, grip.current.from + (event.clientY - grip.current.y) / grip.current.pitch));
    bar.current!.style.translate = `0 ${y * PITCH}px`;
    put(Math.round(y));
  };
  const up = () => {
    if (bar.current) bar.current.style.translate = '';
    setHeld(false);
  };
  const keys = (event: KeyboardEvent) => {
    const next = { ArrowUp: at - 1, ArrowLeft: at - 1, ArrowDown: at + 1, ArrowRight: at + 1, Home: 1, End: end }[event.key];
    if (next === undefined) return;
    event.preventDefault();
    put(next);
  };

  return (
    <>
      <Style name="checkout-divider-groups">{css}</Style>
      <div {...props} className={classes('sp sp-checkout-divider-groups', className)}>
        <div className="sp-checkout-divider-groups-belt">
          <ul>
            {items.map(({ name, price }, index) => (
              <li key={name} className="sp-checkout-divider-groups-row" data-behind={index >= at || undefined} style={vars({ '--d': Math.max(0, index - at) })}>
                <span>{name}</span>
                <span>{`${currency}${price}`}</span>
              </li>
            ))}
          </ul>
          <div className="sp-checkout-divider-groups-slot" />
          <div
            ref={bar}
            className="sp-checkout-divider-groups-bar"
            role="slider"
            tabIndex={0}
            aria-label={label}
            aria-orientation="vertical"
            aria-valuemin={1}
            aria-valuemax={end}
            aria-valuenow={at}
            aria-valuetext={`${totals[0]} ${sum(0, at)}, ${totals[1]} ${sum(at, end)}`}
            data-held={held || undefined}
            data-grab={`0,${-3 * PITCH}`}
            style={vars({ '--at': at })}
            onPointerDown={down}
            onPointerMove={move}
            onPointerUp={up}
            onPointerCancel={up}
            onKeyDown={keys}
          >
            {label}
          </div>
        </div>
        <p className="sp-checkout-divider-groups-sums">
          <span>
            <span>{totals[0]}</span>
            <b>{sum(0, at)}</b>
          </span>
          <span>
            <span>{totals[1]}</span>
            <b>{sum(at, end)}</b>
          </span>
        </p>
      </div>
    </>
  );
}
