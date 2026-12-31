'use client';

import { useId, useState, type ComponentProps } from 'react';
import { vars } from '../kit/split.tsx';
import { Style, classes } from '../kit/style.tsx';

const css = `
.sp-show-working{width:min(100%,420px);border-radius:16px;overflow:clip;background:var(--sp-card)}
.sp-show-working-claim{display:grid;gap:2px;width:100%;padding:18px 20px;text-align:start;line-height:1.25}
.sp-show-working-claim:focus-visible{outline-offset:-4px}
.sp-show-working-claim strong{font-size:44px;letter-spacing:-.045em;line-height:1.05;font-variant-numeric:tabular-nums}
.sp-show-working-ask{margin-top:6px;font-size:14px;font-weight:600;color:var(--sp-tone-ink);text-decoration:underline;text-underline-offset:.25em}
.sp-show-working-fold{background:light-dark(#24352d,#18241e);display:grid;grid-template-rows:0fr;transition:grid-template-rows var(--sp-settle)}
.sp-show-working[data-open] .sp-show-working-fold{grid-template-rows:1fr}
.sp-show-working-board{min-height:0;overflow:clip;visibility:hidden;color:#f4f1e6;transition:visibility 0s 260ms}
.sp-show-working[data-open] .sp-show-working-board{visibility:visible;transition:visibility 0s}
.sp-show-working dl{display:grid;grid-template-columns:1.2em 1fr auto;gap:7px 8px;align-items:baseline;padding:16px 18px 20px;font-size:16px}
.sp-show-working dl>div{display:contents}
.sp-show-working dt{font-size:15px}
.sp-show-working dd{text-align:end}
.sp-show-working dd,.sp-show-working-sign{font-variant-numeric:tabular-nums;font-weight:650}
.sp-show-working dl :is(dt,dd,.sp-show-working-sign){clip-path:inset(-4px 100% -4px 0)}
[dir=rtl] .sp-show-working dl :is(dt,dd,.sp-show-working-sign){clip-path:inset(-4px 0 -4px 100%)}
.sp-show-working[data-open] dl :is(dt,dd,.sp-show-working-sign){clip-path:inset(-4px 0);transition:clip-path 300ms cubic-bezier(.3,0,.5,1) calc(260ms + var(--i)*420ms + var(--j,0)*150ms)}
.sp-show-working-rule{grid-column:1/-1;height:7px;margin-block:4px;border-block:2px solid #f4f1e6;transform-origin:0 0;scale:0 1}
[dir=rtl] .sp-show-working-rule{transform-origin:100% 0}
.sp-show-working[data-open] .sp-show-working-rule{scale:1;transition:scale 340ms cubic-bezier(.4,0,.3,1) calc(260ms + var(--i)*420ms)}
.sp-show-working-sum{font-size:22px;white-space:nowrap;color:#ffd479}
@media (prefers-reduced-motion:reduce){.sp-show-working *{transition:none!important}}
@media (forced-colors:active){.sp-show-working{border:1px solid}}
`;

export interface Factor {
  /** A plain fact somebody can check. */
  fact: string;
  value: string;
  /** What is done with it: `×`, `+`, `−`. Nothing for the first. */
  sign?: string;
}

export interface ShowWorkingProps extends Omit<ComponentProps<'div'>, 'children'> {
  /** The big number, as text. */
  value: string;
  /** What it is a number of. */
  claim: string;
  /** How you got there, line by line. It has to come out right. */
  factors: readonly Factor[];
  /** What it says before and after somebody asks. */
  labels?: { ask: string; hide: string; sum: string };
}

/** A big number that shows its working. Press it and it is worked out underneath in chalk, fact by fact, down to a double line and the same number again. */
export function ShowWorking({ value, claim, factors, labels = { ask: 'How do you get that?', hide: 'Fine, I believe you', sum: 'Comes to' }, className, ...props }: ShowWorkingProps) {
  const [open, setOpen] = useState(false);
  const id = useId();
  return (
    <>
      <Style name="show-working">{css}</Style>
      <div {...props} className={classes('sp sp-show-working', className)} data-open={open || undefined}>
        <button type="button" className="sp-show-working-claim" aria-expanded={open} aria-controls={id} onClick={() => setOpen(!open)}>
          <strong>{value}</strong>
          <span>{claim}</span>
          <span className="sp-show-working-ask">{open ? labels.hide : labels.ask}</span>
        </button>
        <div id={id} className="sp-show-working-fold">
          <div className="sp-show-working-board">
            <dl>
              {factors.map(({ fact, value: part, sign }, index) => (
                <div key={fact} style={vars({ '--i': index })}>
                  <dt style={{ gridColumn: 2 }}>{fact}</dt>
                  <dd style={vars({ '--j': 1 })}>
                    {sign ? <span className="sp-sr">{sign} </span> : null}
                    {part}
                  </dd>
                  <dd className="sp-show-working-sign" aria-hidden="true" style={{ gridColumn: 1, gridRow: index + 1 }}>
                    {sign}
                  </dd>
                </div>
              ))}
              <div style={vars({ '--i': factors.length })}>
                <dd className="sp-show-working-rule" aria-hidden="true" />
                <dt style={{ gridColumn: 2 }}>{labels.sum}</dt>
                <dd className="sp-show-working-sum" style={vars({ '--j': 2 })}>
                  {value}
                </dd>
              </div>
            </dl>
          </div>
        </div>
      </div>
    </>
  );
}
