'use client';

import { useLayoutEffect, useRef, useState, type ComponentProps } from 'react';
import { Style, classes } from '../kit/style.tsx';

const css = `
.sp-cocked-strips{width:min(100%,360px);padding-inline-end:30px}
.sp-cocked-strips-rail{display:grid;gap:3px;padding-block:8px;border-inline:6px solid var(--sp-ink);border-radius:4px;background:var(--sp-soft)}
.sp-cocked-strips-row{position:relative}
.sp-cocked-strips-strip{display:grid;grid-template-columns:52px 1fr 44px;align-items:stretch;height:50px;border-block:1.5px solid var(--sp-edge);background:var(--sp-card);font-size:14px;line-height:1.25;transition:translate var(--sp-loose),rotate var(--sp-loose),box-shadow 200ms}
.sp-cocked-strips-strip>*{display:grid;align-content:center;min-width:0;padding-inline:10px;border-inline-end:1px solid var(--sp-line)}
.sp-cocked-strips-time{font-weight:750;font-variant-numeric:tabular-nums}
.sp-cocked-strips-text span{overflow:clip;text-overflow:ellipsis;white-space:nowrap}
.sp-cocked-strips-text span+span{color:var(--sp-quiet);font-size:13px}
.sp-cocked-strips .sp-cocked-strips-flag{position:relative;justify-items:center;padding:0;border-inline-end:0;transition:background-color 120ms,scale var(--sp-press)}
.sp-cocked-strips-flag:active{scale:.9}
.sp-cocked-strips-flag:focus-visible{outline-offset:-3px}
.sp-cocked-strips-flag svg{width:18px;height:18px;fill:none;stroke:var(--sp-ink);stroke-width:1.8;stroke-linejoin:round;stroke-linecap:round}
.sp-cocked-strips-row[data-cocked] .sp-cocked-strips-strip{translate:28px 0;rotate:-1.2deg;border-color:var(--sp-tone);box-shadow:0 7px 12px -7px color-mix(in oklab,#000 45%,transparent)}
[dir=rtl] .sp-cocked-strips-row[data-cocked] .sp-cocked-strips-strip{translate:-28px 0;rotate:1.2deg}
.sp-cocked-strips-row[data-cocked]{z-index:1}
.sp-cocked-strips .sp-cocked-strips-row[data-cocked] .sp-cocked-strips-flag{background:var(--sp-tone)}
.sp-cocked-strips-row[data-cocked] .sp-cocked-strips-flag svg{stroke:var(--sp-on-tone);fill:var(--sp-on-tone)}
@media (prefers-reduced-motion:reduce){.sp-cocked-strips-strip,.sp-cocked-strips-flag{transition:none}}
@media (forced-colors:active){.sp-cocked-strips-strip{border:1.5px solid CanvasText}}
`;

export interface CockedStripsProps extends Omit<ComponentProps<'div'>, 'children'> {
  /** The strips, in their order now. */
  items: readonly { id: string; time: string; title: string; detail: string }[];
  /** Ids that are flagged to begin with. */
  flagged?: readonly string[];
  /** Name of the flag button. `{title}` is filled in. */
  flagLabel?: string;
}

/**
 * A rack of flight strips. A flagged one is jogged sideways out of the stack
 * and keeps that offset through every new order until you clear it.
 */
export function CockedStrips({ items, flagged = [], flagLabel = 'Flag {title}', className, ...props }: CockedStripsProps) {
  const [cocked, setCocked] = useState(flagged);
  const list = useRef<HTMLOListElement>(null);
  const tops = useRef(new Map<string, number>());

  useLayoutEffect(() => {
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    for (const row of (list.current?.children ?? []) as HTMLCollectionOf<HTMLElement>) {
      const id = row.dataset.id ?? '';
      const was = tops.current.get(id);
      tops.current.set(id, row.offsetTop);
      if (calm || was === undefined || was === row.offsetTop) continue;
      // Each strip is slid out of its slot, along the rack and back in.
      const from = was - row.offsetTop;
      row.animate({ translate: [`0 ${from}px`, `10px ${from * 0.92}px`, `10px ${from * 0.08}px`, '0 0'], offset: [0, 0.18, 0.82, 1] }, { duration: 420 + Math.abs(from), easing: 'cubic-bezier(.6,0,.3,1)' });
    }
  }, [items]);

  return (
    <>
      <Style name="cocked-strips">{css}</Style>
      <div {...props} className={classes('sp sp-cocked-strips', className)}>
        <ol ref={list} className="sp-cocked-strips-rail">
          {items.map(({ id, time, title, detail }) => {
            const on = cocked.includes(id);
            return (
              <li key={id} data-id={id} className="sp-cocked-strips-row" data-cocked={on || undefined}>
                <div className="sp-cocked-strips-strip">
                  <span className="sp-cocked-strips-time">{time}</span>
                  <span className="sp-cocked-strips-text">
                    <span>{title}</span>
                    <span>{detail}</span>
                  </span>
                  <button type="button" className="sp-cocked-strips-flag" aria-pressed={on} aria-label={flagLabel.replace('{title}', title)} onClick={() => setCocked(on ? cocked.filter((other) => other !== id) : [...cocked, id])}>
                    <svg viewBox="0 0 18 18" aria-hidden="true">
                      <path d="M4 16V2.5M4 3h10l-2.5 3.5L14 10H4" />
                    </svg>
                  </button>
                </div>
              </li>
            );
          })}
        </ol>
      </div>
    </>
  );
}
