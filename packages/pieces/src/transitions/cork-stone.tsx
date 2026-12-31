'use client';

import { useLayoutEffect, useRef, type ComponentProps, type ReactNode } from 'react';
import { animate } from '../kit/spring.ts';
import { Style, classes } from '../kit/style.tsx';

const css = `
.sp-cork-stone{position:relative;overflow:clip;width:min(100%,400px);border-radius:14px;background:var(--sp-card)}
.sp-cork-stone ul{position:relative;display:grid;gap:4px;padding:6px 6px 26px}
.sp-cork-stone li{padding:11px 14px;border-radius:9px;background:var(--sp-soft)}
.sp-cork-stone-water{position:absolute;inset:auto 0 0;height:20px;background:color-mix(in oklab,var(--sp-1) 42%,var(--sp-card));border-top:2.5px solid var(--sp-1)}
@media (forced-colors:active){.sp-cork-stone,.sp-cork-stone li{border:1px solid}}
`;

export interface FloatingRow {
  id: string;
  content: ReactNode;
}

export interface CorkStoneProps extends Omit<ComponentProps<'div'>, 'children'> {
  /** The list. Give it another one and what is gone sinks, and what is new floats up. */
  rows: readonly FloatingRow[];
}

const CORK = 'linear(0,.09 5%,.34 11%,.7 18%,1 25%,1.14 32%,1.16 37%,1.08 45%,.97 54%,.945 60%,.98 69%,1.015 79%,1.01 88%,1)';

/** When a list changes, old rows go down like stones and new ones come up like corks: past the line, back, and at rest, while the others ride the swell they make. */
export function CorkStone({ rows, className, ...props }: CorkStoneProps) {
  const list = useRef<HTMLUListElement>(null);
  const before = useRef<Map<string, { top: number; row: HTMLElement }> | null>(null);
  const key = rows.map(({ id }) => id).join(' ');

  useLayoutEffect(() => {
    const element = list.current;
    if (!element) return;
    const now = new Map([...element.querySelectorAll<HTMLElement>(':scope > li:not([data-sinking])')].map((row) => [row.dataset.row!, { top: row.offsetTop, row }]));
    const old = before.current;
    before.current = now;
    if (!old) return;
    const floor = element.offsetHeight;
    let nth = 0;
    for (const [id, { top, row }] of now) {
      const was = old.get(id);
      if (!was) {
        animate(row, { translate: [`0 ${floor - top + 30}px`, '0 0'] }, { duration: 1300, easing: CORK, delay: 160 + 90 * nth++, fill: 'backwards' });
        animate(row, { rotate: ['4deg', '-1.8deg', '1deg', '0deg'] }, { duration: 1300, easing: 'ease-in-out', delay: 160 + 90 * nth, fill: 'backwards' });
      } else {
        const by = was.top - top;
        // The ones that stay are lifted by the wave, one after another.
        animate(row, { translate: [`0 ${by}px`, `0 ${by * 0.4 - 7}px`, '0 5px', '0 -2px', '0 0'] }, { duration: 900, easing: 'ease-in-out', delay: 40 + top * 0.5, fill: 'backwards' });
      }
    }
    for (const [id, { top, row }] of old) {
      if (now.has(id)) continue;
      const stone = row.cloneNode(true) as HTMLElement;
      stone.setAttribute('aria-hidden', 'true');
      stone.dataset.sinking = '';
      stone.inert = true;
      Object.assign(stone.style, { position: 'absolute', insetInline: '6px', top: `${top}px`, zIndex: '1' });
      element.append(stone);
      const sinks = animate(stone, { translate: ['0 0', '0 -3px', `0 ${floor - top + 40}px`], rotate: ['0deg', '0.5deg', top % 2 ? '-7deg' : '6deg'], offset: [0, 0.14, 1] }, { duration: 620, easing: 'cubic-bezier(.5,.02,.86,.5)', fill: 'forwards' });
      const gone = (): void => stone.remove();
      if (sinks) void sinks.finished.then(gone, gone);
      else gone();
    }
  }, [key]);

  return (
    <>
      <Style name="cork-stone">{css}</Style>
      <div {...props} className={classes('sp sp-cork-stone', className)}>
        <ul ref={list}>
          {rows.map(({ id, content }) => (
            <li key={id} data-row={id}>
              {content}
            </li>
          ))}
        </ul>
        <span className="sp-cork-stone-water" aria-hidden="true" />
      </div>
    </>
  );
}
