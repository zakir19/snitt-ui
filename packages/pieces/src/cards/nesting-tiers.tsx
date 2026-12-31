'use client';

import { useEffect, useId, useRef, useState, type ComponentProps } from 'react';
import { vars } from '../kit/split.tsx';
import { Style, classes } from '../kit/style.tsx';

/** A nesting doll, 80 wide and 118 high, that comes apart at its waist, line 68. */
const BODY = 'M40 3C54 3 63 15 61.500 30C60.800 38 63 41 68 47C75 56 78 70 78 84C78 106 66 117 40 117C14 117 2 106 2 84C2 70 5 56 12 47C17 41 19.200 38 18.500 30C17 15 26 3 40 3Z';

const css = `
.sp-nesting-tiers{width:min(100%,312px);border:0;margin:0;padding:0 0 4px;border-radius:18px;background:var(--sp-card)}
.sp-nesting-tiers-stage{position:relative;height:184px;margin-top:4px}
.sp-nesting-tiers-stage::after{content:'';position:absolute;inset-inline:14px;bottom:8px;border-bottom:2px solid var(--sp-line)}
.sp-nesting-tiers-spot{position:absolute;bottom:9px;inset-inline-start:33.333%;width:33.333%;display:grid;justify-items:center;--s:1}
[dir=rtl] .sp-nesting-tiers-spot{--s:-1}
.sp-nesting-tiers-doll{translate:calc(var(--col)*var(--s)*100%) 0;transition:translate var(--sp-move) var(--wait),opacity 200ms var(--wait)}
.sp-nesting-tiers-doll svg{width:var(--w);height:auto;overflow:visible;transform-origin:50% 100%}
.sp-nesting-tiers-doll[data-out] svg{animation:sp-nesting-tiers-hop 620ms var(--wait) both}
@keyframes sp-nesting-tiers-hop{0%{translate:0 0}38%{translate:0 -46px;animation-timing-function:cubic-bezier(.5,0,1,.6)}72%{translate:0 0;scale:1.08 .9}86%{translate:0 -4px;scale:.98 1.02}}
.sp-nesting-tiers-doll[data-gone]{opacity:0;translate:0 -40px}
.sp-nesting-tiers-lid{transform-origin:12px 68px;transition:translate var(--sp-loose) var(--wait),rotate var(--sp-loose) var(--wait)}
.sp-nesting-tiers-open .sp-nesting-tiers-lid{translate:calc(var(--s)*6px) -30px;rotate:calc(var(--s)*-7deg)}
[dir=rtl] .sp-nesting-tiers-lid{transform-origin:68px 68px}
.sp-nesting-tiers-mouth{opacity:0;transition:opacity 120ms var(--wait)}
.sp-nesting-tiers-open .sp-nesting-tiers-mouth{opacity:1}
[data-phase=shut] :is(.sp-nesting-tiers-lid,.sp-nesting-tiers-mouth,.sp-nesting-tiers-doll){transition-duration:240ms;transition-timing-function:var(--sp-both)}
.sp-nesting-tiers-ghost{fill:none;stroke:var(--sp-edge);stroke-width:1.5;stroke-dasharray:5 5;opacity:0;transition:opacity 240ms}
.sp-nesting-tiers-ghost[data-show]{opacity:.7}
.sp-nesting-tiers-plans{display:grid;grid-template-columns:repeat(3,1fr)}
.sp-nesting-tiers-plan{position:relative;display:grid;align-content:start;justify-items:center;gap:3px;text-align:center;padding:8px 3px 10px;border-radius:12px;border:1.5px solid transparent;transition:background-color 160ms,border-color 160ms}
.sp-nesting-tiers-plan input{position:absolute;inset:0;width:100%;height:100%;opacity:0}
.sp-nesting-tiers-plan b{font-size:14px}
.sp-nesting-tiers-plan span{font-size:13px}
.sp-nesting-tiers-plan small{font-size:12px;line-height:1.35;color:var(--sp-quiet)}
.sp-nesting-tiers-plan[data-in] small{color:var(--sp-ink)}
.sp-nesting-tiers-plan:has(:checked){border-color:var(--sp-ink);background:var(--sp-soft)}
.sp-nesting-tiers-plan:has(:checked) small{color:var(--sp-ink)}
.sp-nesting-tiers-plan:has(:focus-visible){outline:2px solid var(--sp-ring);outline-offset:2px}
@media (prefers-reduced-motion:reduce){.sp-nesting-tiers-doll,.sp-nesting-tiers-lid,.sp-nesting-tiers-mouth{transition:opacity 200ms}.sp-nesting-tiers-doll[data-out] svg{animation:none}}
`;

export interface NestingPlan {
  /** The name of the plan. */
  name: string;
  /** What it costs, such as “€79 a year”. */
  price: string;
  /** Only what it adds to the plan inside it. */
  adds: string;
}

export interface NestingTiersProps extends Omit<ComponentProps<'fieldset'>, 'onChange'> {
  /** Three plans, the largest first. Each holds the ones after it. */
  plans: readonly [NestingPlan, NestingPlan, NestingPlan];
  /** Name of the group of plans. */
  label?: string;
  /** Called with the name of the chosen plan. */
  onValueChange?: (name: string) => void;
}

const DOLLS = [
  { width: 94, color: 'var(--sp-5)' },
  { width: 76, color: 'var(--sp-6)' },
  { width: 58, color: 'var(--sp-2)' },
] as const;

/** Three plans, one inside the next like nesting dolls. Choosing one opens it and sets out what it holds. */
export function NestingTiers({ plans, label = 'Choose a plan', onValueChange, className, ...props }: NestingTiersProps) {
  const [chosen, setChosen] = useState<number | null>(null);
  const [open, setOpen] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const id = useId();
  useEffect(() => () => clearTimeout(timer.current), []);

  const choose = (index: number): void => {
    clearTimeout(timer.current);
    // First everything goes back into one doll, then that one opens.
    setOpen(false);
    setChosen(index);
    timer.current = setTimeout(() => setOpen(true), chosen === null ? 90 : 300);
    onValueChange?.(plans[index]?.name ?? '');
  };

  return (
    <>
      <Style name="nesting-tiers">{css}</Style>
      <fieldset {...props} className={classes('sp sp-nesting-tiers', className)}>
        <legend className="sp-sr">{label}</legend>
        <div className="sp-nesting-tiers-stage" aria-hidden="true" data-phase={open ? 'open' : 'shut'}>
          {DOLLS.map(({ width }, index) => (
            <div key={`ghost ${width}`} className="sp-nesting-tiers-spot" style={{ translate: `calc(${index - 1}*var(--s)*100%) 0` }}>
              <svg className="sp-nesting-tiers-ghost" data-show={(open && chosen !== null && index < chosen) || undefined} viewBox="0 0 80 118" width={width}>
                <path d={BODY} />
              </svg>
            </div>
          ))}
          {DOLLS.map(({ width, color }, index) => {
            const from = chosen ?? 0;
            const gone = index < from;
            const rank = index - from;
            const out = open && !gone;
            return (
              // The largest is drawn on top, so the others can hide inside it.
              <div key={width} className="sp-nesting-tiers-spot" style={{ zIndex: 3 - index }}>
                <div
                  className={classes('sp-nesting-tiers-doll', out && index < 2 && 'sp-nesting-tiers-open')}
                  data-gone={gone || undefined}
                  data-out={(out && rank > 0) || undefined}
                  style={vars({ '--col': out ? index - 1 : 0, '--w': `${width}px`, '--wait': open ? `${Math.max(0, rank) * 280}ms` : '0ms' })}
                >
                  <svg viewBox="0 0 80 118">
                    <clipPath id={`${id}top`}>
                      <path d="M-4 -4H84V68H-4Z" />
                    </clipPath>
                    <clipPath id={`${id}foot`}>
                      <path d="M-4 68H84V122H-4Z" />
                    </clipPath>
                    <ellipse className="sp-nesting-tiers-mouth" cx="40" cy="68" rx="36" ry="7" fill="var(--sp-ink)" />
                    <g clipPath={`url(#${id}foot)`}>
                      <path d={BODY} fill={color} />
                    </g>
                    <path d="M4 70Q40 82 76 70" fill="none" stroke="var(--sp-card)" strokeWidth="3" />
                    <g fill="var(--sp-card)">
                      {[0, 72, 144, 216, 288].map((turn) => (
                        <ellipse key={turn} cx="40" cy="87" rx="5" ry="8" transform={`rotate(${turn} 40 95)`} />
                      ))}
                      <circle cx="40" cy="95" r="4.500" fill="var(--sp-ink)" />
                    </g>
                    <g className="sp-nesting-tiers-lid">
                      <g clipPath={`url(#${id}top)`}>
                        <path d={BODY} fill={color} />
                      </g>
                      <circle cx="40" cy="30" r="17" fill="#f7e3cf" />
                      <path d="M23 30C22 8 58 8 57 30C50 28 44 22 40 17C36 22 30 28 23 30Z" fill="#33241f" />
                      <path d="M32 31q2.500 2 5 0M43 31q2.500 2 5 0M37 40q3 2.500 6 0" fill="none" stroke="#33241f" strokeWidth="1.600" strokeLinecap="round" />
                      <circle cx="29" cy="37" r="3" fill="#e8877a" />
                      <circle cx="51" cy="37" r="3" fill="#e8877a" />
                      <path d="M14 60Q40 70 66 60" fill="none" stroke="var(--sp-card)" strokeWidth="3" />
                    </g>
                  </svg>
                </div>
              </div>
            );
          })}
        </div>
        <div className="sp-nesting-tiers-plans">
          {plans.map((plan, index) => (
            <label key={plan.name} className="sp-nesting-tiers-plan" data-in={(chosen !== null && index >= chosen) || undefined}>
              <input type="radio" name={`${id}plan`} checked={chosen === index} onChange={() => choose(index)} />
              <b>{plan.name}</b>
              <span>{plan.price}</span>
              <small>{plan.adds}</small>
            </label>
          ))}
        </div>
      </fieldset>
    </>
  );
}
