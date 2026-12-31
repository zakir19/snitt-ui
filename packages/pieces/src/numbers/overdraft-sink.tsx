'use client';

import { useRef, useState, type ComponentProps } from 'react';
import { useTween } from '../kit/chart.tsx';
import { formatNumber } from '../kit/scale.ts';
import { vars } from '../kit/split.tsx';
import { animate } from '../kit/spring.ts';
import { Style, classes } from '../kit/style.tsx';

const css = `
.sp-overdraft-sink{display:grid;gap:14px;width:min(100%,380px)}
.sp-overdraft-sink-tank{position:relative;height:178px;border-radius:14px;overflow:clip;background:var(--sp-card)}
.sp-overdraft-sink-float{position:absolute;inset-inline:0;top:34px;display:grid;justify-items:center;translate:0 calc(var(--deep)*1px);transition:translate 1100ms linear(0,.12 6%,.45 14%,.82 23%,1.06 32%,1.12 39%,1.06 47%,.97 56%,.95 63%,.985 72%,1.015 82%,1)}
.sp-overdraft-sink-sum{font-size:46px;font-weight:750;letter-spacing:-.045em;line-height:52px;font-variant-numeric:tabular-nums;white-space:nowrap}
.sp-overdraft-sink-hull{width:min(76%,250px);height:12px;border-radius:3px 3px 12px 12px;background:var(--sp-ink)}
.sp-overdraft-sink-water{position:absolute;inset:96px 0 0;overflow:visible;width:100%;height:82px}
.sp-overdraft-sink-water path{fill:color-mix(in oklab,var(--sp-1) 34%,transparent)}
.sp-overdraft-sink-water path+path{fill:none;stroke:var(--sp-1);stroke-width:2.5;vector-effect:non-scaling-stroke}
.sp-overdraft-sink-zero{position:absolute;inset-inline-start:12px;top:73px;font-size:13px;color:var(--sp-quiet)}
.sp-overdraft-sink-moves{display:flex;flex-wrap:wrap;gap:8px}
.sp-overdraft-sink button{flex:1 1 150px;min-height:44px;padding:4px 14px;border-radius:10px;border:1.5px solid var(--sp-edge);font-weight:600;font-size:15px;transition:scale 120ms,background-color 120ms}
.sp-overdraft-sink button:hover{background:var(--sp-soft)}
.sp-overdraft-sink button:active{scale:.97}
.sp-overdraft-sink-amount{font-variant-numeric:tabular-nums;color:var(--sp-quiet);font-weight:500}
@media (prefers-reduced-motion:reduce){.sp-overdraft-sink-float,.sp-overdraft-sink button{transition:none}}
@media (forced-colors:active){.sp-overdraft-sink-tank{border:1px solid}}
`;

export interface Move {
  label: string;
  /** What it adds to the balance, or takes from it when it is negative. */
  amount: number;
}

export interface OverdraftSinkProps extends Omit<ComponentProps<'div'>, 'children'> {
  /** What is on the account at first. */
  defaultBalance?: number;
  /** What can happen to it. Each is a button. */
  moves: readonly Move[];
  /** The currency, as a code. */
  currency?: string;
  /** The amount below zero at which it lies on the bottom. */
  deepest?: number;
}

const WAVE = `M0 4Q12.5 0 25 4T50 4T75 4T100 4`;

/** A balance floats. Below zero it sinks through the waterline, takes a minus sign, and lies half under until somebody pays in. */
export function OverdraftSink({ defaultBalance = 640, moves, currency = 'SEK', deepest = 2000, className, ...props }: OverdraftSinkProps) {
  const [balance, setBalance] = useState(defaultBalance);
  const root = useRef<HTMLDivElement>(null);
  const float = useRef<HTMLDivElement>(null);
  const [shown = balance] = useTween([balance], 'settle', undefined, root);
  const money = (value: number): string => formatNumber(value, { style: 'currency', currency, maximumFractionDigits: 0 }, 'en-SE');
  // It rides on the water, and goes under in proportion to what is missing.
  const deep = balance >= 0 ? 0 : 18 + Math.min(1, -balance / deepest) * 42;
  return (
    <>
      <Style name="overdraft-sink">{css}</Style>
      <div {...props} ref={root} className={classes('sp sp-overdraft-sink', className)}>
        <div className="sp-overdraft-sink-tank">
          <span className="sp-overdraft-sink-zero" aria-hidden="true">
            0
          </span>
          <div ref={float} className="sp-overdraft-sink-float" style={vars({ '--deep': deep.toFixed(1) })}>
            <span className="sp-overdraft-sink-sum" aria-hidden="true">
              {money(Math.round(shown))}
            </span>
            <span className="sp-overdraft-sink-hull" />
          </div>
          <svg className="sp-overdraft-sink-water" viewBox="0 0 100 82" preserveAspectRatio="none" aria-hidden="true">
            <path d={`${WAVE}V82H0Z`} />
            <path d={WAVE} />
          </svg>
        </div>
        <p role="status" className="sp-sr">
          {money(balance)}
          {balance < 0 ? ', overdrawn' : ''}
        </p>
        <div className="sp-overdraft-sink-moves">
          {moves.map(({ label, amount }) => (
            <button
              key={label}
              type="button"
              onClick={() => {
                setBalance(balance + amount);
                // What lands on it tips it first to one side, then to the other.
                animate(float.current, { rotate: ['0deg', amount < 0 ? '4deg' : '-3deg', '-1.6deg', '.7deg', '0deg'] }, { duration: 1100, easing: 'ease-in-out' });
              }}
            >
              {label} <span className="sp-overdraft-sink-amount">{`${amount > 0 ? '+' : ''}${money(amount)}`}</span>
            </button>
          ))}
        </div>
      </div>
    </>
  );
}
