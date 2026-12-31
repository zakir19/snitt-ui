'use client';

import { useId, useState, type ComponentProps } from 'react';
import { vars } from '../kit/split.tsx';
import { Style, classes } from '../kit/style.tsx';

const css = `
.sp-pea-pod-row{--skin:var(--sp-good);--inside:color-mix(in oklab,var(--sp-good) 24%,var(--sp-card));--way:1;display:grid;gap:14px;width:min(100%,356px);padding-inline:8px}
[dir=rtl] .sp-pea-pod-row{--way:-1}
.sp-pea-pod-row-pod{position:relative}
.sp-pea-pod-row-top{position:relative;display:flex;align-items:center;justify-content:space-between;gap:12px;width:100%;min-height:50px;padding:6px 30px 4px 34px;border-radius:44px 22px 3px 3px/46px 30px 3px 3px;background:var(--skin);text-align:start;font-weight:700;transition:translate var(--sp-pop),border-radius 300ms var(--sp-out)}
.sp-pea-pod-row .sp-pea-pod-row-top{color:#fff}
.sp-pea-pod-row-note{font-weight:500;font-size:13px}
.sp-pea-pod-row-top:active{translate:0 2px}
.sp-pea-pod-row-mid{display:grid;grid-template-rows:0fr;transition:grid-template-rows 280ms var(--sp-both)}
.sp-pea-pod-row-clip{min-height:0;overflow:clip}
.sp-pea-pod-row-bed{display:flex;justify-content:space-between;align-items:center;padding:9px 6px;background:var(--inside);border-inline:3px solid var(--skin)}
.sp-pea-pod-row-keel{display:block;height:15px;margin-top:2px;border-radius:3px 3px 22px 44px/3px 3px 15px 15px;background:var(--skin);filter:brightness(.82)}
.sp-pea-pod-row-stem{position:absolute;inset-inline-start:-6px;top:-7px;width:30px;height:30px;fill:none;stroke:var(--skin);stroke-width:3.5;stroke-linecap:round;pointer-events:none}
[dir=rtl] .sp-pea-pod-row-stem{scale:-1 1}
.sp-pea-pod-row-pea{--from:calc((var(--i)*-74px - 90px)*var(--way));translate:var(--from) 0;rotate:calc((var(--i)*-136deg - 166deg)*var(--way));transition:translate 180ms var(--sp-both),rotate 180ms var(--sp-both)}
.sp-pea-pod-row-skin{display:grid;place-content:center;width:64px;height:64px;border-radius:50%;background:radial-gradient(circle at 34% 28%,light-dark(#ffffffc4,#ffffff2e),transparent 34%),color-mix(in oklab,var(--sp-good) 42%,var(--sp-card));box-shadow:inset 0 -5px 0 color-mix(in oklab,var(--sp-good) 60%,transparent);text-align:center;line-height:1.15}
.sp-pea-pod-row-value{font-weight:750;font-size:17px}
.sp-pea-pod-row-label{font-size:12px}
.sp-pea-pod-row-pod[data-open] .sp-pea-pod-row-mid{grid-template-rows:1fr;transition:grid-template-rows var(--sp-loose)}
.sp-pea-pod-row-pod[data-open] .sp-pea-pod-row-top{border-radius:44px 22px 16px 16px/46px 30px 9px 9px}
.sp-pea-pod-row-pod[data-open] .sp-pea-pod-row-pea{translate:0 0;rotate:0deg;transition:translate 560ms linear(0,.12 14%,.42 32%,.8 52%,1 66%,.93 76%,1 87%,.985 93%,1) calc(90ms + (var(--n) - 1 - var(--i))*120ms),rotate 560ms linear(0,.12 14%,.42 32%,.8 52%,1 66%,.93 76%,1 87%,.985 93%,1) calc(90ms + (var(--n) - 1 - var(--i))*120ms)}
/* The next one along arrives and knocks into it. */
.sp-pea-pod-row-pod[data-open] .sp-pea-pod-row-pea:not(:first-child) .sp-pea-pod-row-skin{animation:sp-pea-pod-row-knock 300ms ease-out calc(460ms + (var(--n) - var(--i))*120ms)}
@keyframes sp-pea-pod-row-knock{30%{translate:calc(6px*var(--way)) 0;scale:.93 1.05}65%{translate:calc(-2px*var(--way)) 0}}
@media (prefers-reduced-motion:reduce){.sp-pea-pod-row *{transition:none!important;animation:none!important}}
@media (forced-colors:active){.sp-pea-pod-row-top,.sp-pea-pod-row-skin,.sp-pea-pod-row-keel{border:2px solid ButtonText}}
`;

export interface PeaPod {
  title: string;
  note?: string;
  /** The details inside, four fit on a phone. */
  peas: readonly { value: string; label: string }[];
}

export interface PeaPodRowProps extends Omit<ComponentProps<'ul'>, 'children'> {
  /** One pod per row. */
  items: readonly PeaPod[];
}

/** Rows that split along their seam like pea pods, so the details inside can roll to their places. */
export function PeaPodRow({ items, className, ...props }: PeaPodRowProps) {
  const [open, setOpen] = useState<readonly string[]>([]);
  const id = useId();
  return (
    <>
      <Style name="pea-pod-row">{css}</Style>
      <ul {...props} className={classes('sp sp-pea-pod-row', className)}>
        {items.map(({ title, note, peas }, row) => {
          const isOpen = open.includes(title);
          return (
            <li key={title} className="sp-pea-pod-row-pod" data-open={isOpen || undefined}>
              <button type="button" className="sp-pea-pod-row-top" aria-expanded={isOpen} aria-controls={`${id}-${row}`} onClick={() => setOpen(isOpen ? open.filter((other) => other !== title) : [...open, title])}>
                <span>{title}</span>
                {note && <span className="sp-pea-pod-row-note">{note}</span>}
              </button>
              <svg className="sp-pea-pod-row-stem" viewBox="0 0 30 30" aria-hidden="true">
                <path d="M17 17C10 13 5 9 7 5s8-2 6 2" />
              </svg>
              <div className="sp-pea-pod-row-mid" id={`${id}-${row}`} inert={!isOpen}>
                <div className="sp-pea-pod-row-clip">
                  <ul className="sp-pea-pod-row-bed" style={vars({ '--n': peas.length })}>
                    {peas.map(({ value, label }, index) => (
                      <li key={label} className="sp-pea-pod-row-pea" style={vars({ '--i': index })}>
                        <span className="sp-pea-pod-row-skin">
                          <span className="sp-pea-pod-row-value">{value}</span>
                          <span className="sp-pea-pod-row-label">{label}</span>
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
              <span className="sp-pea-pod-row-keel" aria-hidden="true" />
            </li>
          );
        })}
      </ul>
    </>
  );
}
