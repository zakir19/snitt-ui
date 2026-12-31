'use client';

import { useRef, useState, type ComponentProps } from 'react';
import { vars } from '../kit/split.tsx';
import { animate } from '../kit/spring.ts';
import { Style, classes } from '../kit/style.tsx';

const css = `
.sp-conductor-punch-pager{position:relative;width:min(100%,460px);padding-block:22px 40px}
.sp-conductor-punch-pager ol{display:flex;height:64px;filter:drop-shadow(0 2px 3px rgb(0 0 0/.18))}
.sp-conductor-punch-pager li{position:relative;flex:1 1 0;min-width:0}
.sp-conductor-punch-pager li+li::before{content:'';position:absolute;z-index:1;inset-block:4px;inset-inline-start:-1px;border-inline-start:2px dotted light-dark(rgb(60 40 10/.45),rgb(60 40 10/.6))}
.sp-conductor-punch-pager-page{display:grid;align-content:start;justify-items:center;width:100%;height:100%;padding-top:7px;background:light-dark(#f4dfae,#e3c98d);color:#2b2110;font-weight:700;font-size:19px;font-variant-numeric:tabular-nums}
.sp-conductor-punch-pager li[data-gone] .sp-conductor-punch-pager-page{mask:radial-gradient(circle at 50% 47px,transparent 6.5px,#000 7.2px)}
.sp-conductor-punch-pager li:first-child .sp-conductor-punch-pager-page{border-start-start-radius:9px;border-end-start-radius:9px}
.sp-conductor-punch-pager li:last-child .sp-conductor-punch-pager-page{border-start-end-radius:9px;border-end-end-radius:9px}
.sp-conductor-punch-pager-page:hover{background:light-dark(#fae9c0,#ecd6a2)}
.sp-conductor-punch-pager-page[aria-current]{background:#2b2110;color:#fff4d8}
.sp-conductor-punch-pager-page:focus-visible{outline-offset:-4px;outline-color:currentColor}
.sp-conductor-punch-pager-chad{position:absolute;inset-inline-start:calc(50% - 6.5px);top:40px;width:13px;height:13px;border-radius:50%;background:light-dark(#e3c98d,#cfb274);pointer-events:none;visibility:hidden}
.sp-conductor-punch-pager-jaw{position:absolute;z-index:2;top:62px;inset-inline-start:calc((var(--at) + .5)*100%/var(--count) - 22px);width:44px;height:74px;pointer-events:none;translate:0 34px;opacity:0}
.sp-conductor-punch-pager-jaw path{fill:none;stroke:light-dark(#4b5260,#c3c8d2);stroke-width:5.5;stroke-linecap:round}
.sp-conductor-punch-pager-jaw :is(rect,circle){fill:light-dark(#4b5260,#c3c8d2)}
.sp-conductor-punch-pager-jaw circle+circle{fill:light-dark(#d9b25c,#8a6a24)}
@media (forced-colors:active){.sp-conductor-punch-pager-page{border:1px solid}.sp-conductor-punch-pager-page[aria-current]{background:Highlight;color:HighlightText}}
`;

export interface ConductorPunchPagerProps extends Omit<ComponentProps<'nav'>, 'children'> {
  /** How many pages there are. Up to eight fit a phone. */
  pages: number;
  /** The page it starts on, from 1. */
  defaultPage?: number;
  /** Called with the page somebody goes to. */
  onPageChange?: (page: number) => void;
  /** What a page is called, and one that has been read. `{page}` is filled in. */
  labels?: { page: string; read: string };
}

/** Page numbers printed on a strip of tickets. The one you leave gets punched: the pliers bite, the chad falls out, and the hole stays to show where you have been. */
export function ConductorPunchPager({ pages, defaultPage = 1, onPageChange, labels = { page: 'Page {page}', read: 'Page {page}, read' }, className, style, ...props }: ConductorPunchPagerProps) {
  const [page, setPage] = useState(defaultPage);
  const [read, setRead] = useState<readonly number[]>([]);
  const jaw = useRef<SVGSVGElement>(null);
  const chads = useRef<(HTMLSpanElement | null)[]>([]);

  const go = (next: number): void => {
    if (next === page) return;
    const left = page;
    onPageChange?.(next);
    setPage(next);
    setRead((old) => (old.includes(left) ? old : [...old, left]));
    if (read.includes(left)) return;
    // The pliers come up from below, close, and are gone before the chad has landed.
    if (jaw.current) jaw.current.style.setProperty('--at', String(left - 1));
    animate(jaw.current, { translate: ['0 34px', '0 -14px', '0 -14px', '0 34px'], scale: ['1', '1', '1 .88', '1'], opacity: [1, 1, 1, 1], offset: [0, 0.36, 0.5, 1] }, { duration: 420, easing: 'ease-in-out' });
    const chad = chads.current[left - 1];
    animate(chad, { translate: ['0 0', '2px 14px', '7px 74px'], rotate: ['0deg', '60deg', '300deg'], visibility: ['visible', 'visible', 'visible'], offset: [0, 0.35, 1] }, { duration: 560, delay: 190, easing: 'cubic-bezier(.4,0,.9,.6)' });
    animate(chad, { opacity: [1, 1, 0], offset: [0, 0.8, 1] }, { duration: 560, delay: 190, easing: 'linear' });
  };

  return (
    <>
      <Style name="conductor-punch-pager">{css}</Style>
      <nav aria-label="Pages" {...props} className={classes('sp sp-conductor-punch-pager', className)} style={{ ...vars({ '--count': pages }), ...style }}>
        <ol>
          {Array.from({ length: pages }, (_, index) => {
            const number = index + 1;
            const isRead = read.includes(number) && number !== page;
            return (
              <li key={number} data-gone={read.includes(number) || undefined}>
                <button type="button" className="sp-conductor-punch-pager-page" aria-current={number === page ? 'page' : undefined} aria-label={(isRead ? labels.read : labels.page).replace('{page}', String(number))} onClick={() => go(number)}>
                  {number}
                </button>
                <span
                  ref={(node) => {
                    chads.current[index] = node;
                  }}
                  className="sp-conductor-punch-pager-chad"
                  aria-hidden="true"
                />
              </li>
            );
          })}
        </ol>
        <svg ref={jaw} className="sp-conductor-punch-pager-jaw" viewBox="0 0 44 74" aria-hidden="true" style={vars({ '--at': 0 })}>
          {/* Punch pliers: a short thick head, a screw, and two handles that bow out. */}
          <path d="M19 26C6 36 5 52 13 70M25 26C38 36 39 52 31 70" />
          <rect x="13" y="1" width="18" height="21" rx="4" />
          <circle cx="22" cy="25" r="7" />
          <circle cx="22" cy="25" r="2.6" />
        </svg>
      </nav>
    </>
  );
}
