'use client';

import { useRef, type ComponentProps, type ReactNode } from 'react';
import { Style, classes } from '../kit/style.tsx';

const OUT = '--sp-airtight-drawers-out';

const css = `
@property ${OUT}{syntax:'<length>';inherits:true;initial-value:0px}
.sp-airtight-drawers{display:grid;gap:4px;width:min(100%,360px);padding:10px;border:2px solid var(--sp-ink);border-radius:14px;background:var(--sp-soft);interpolate-size:allow-keywords}
.sp-airtight-drawers-drawer{position:relative}
.sp-airtight-drawers-front{position:relative;display:flex;align-items:center;justify-content:space-between;gap:12px;min-height:58px;padding:0 20px;list-style:none;border:1.5px solid var(--sp-edge);border-radius:7px;background:var(--sp-card);font-weight:600;translate:0 var(${OUT});scale:var(--grow,1);box-shadow:0 calc(var(${OUT})*.9) calc(var(${OUT})*1.2) -4px color-mix(in oklab,#000 38%,transparent);transition:scale var(--sp-press)}
.sp-airtight-drawers-front::-webkit-details-marker{display:none}
.sp-airtight-drawers-front:active{scale:.985}
.sp-airtight-drawers-front:focus-visible{outline-offset:1px}
.sp-airtight-drawers-pull{flex:none;width:52px;height:16px;border-radius:3px 3px 12px 12px;background:var(--sp-ink);box-shadow:inset 0 5px 0 color-mix(in oklab,var(--sp-paper) 30%,transparent)}
/* The box behind the front: you only see into it when the front has come towards you. */
.sp-airtight-drawers-front::before{content:'';position:absolute;bottom:100%;inset-inline:6px;height:var(${OUT});overflow:clip;background:linear-gradient(color-mix(in oklab,var(--sp-ink) 45%,var(--sp-soft)),color-mix(in oklab,var(--sp-ink) 14%,var(--sp-soft)));border-inline:5px solid var(--sp-edge)}
.sp-airtight-drawers-drawer::details-content{block-size:0;overflow:clip;transition:block-size 260ms var(--sp-both),content-visibility 260ms allow-discrete}
.sp-airtight-drawers-drawer[open]::details-content{block-size:auto;transition:block-size var(--sp-settle),content-visibility 425ms allow-discrete}
.sp-airtight-drawers-tray{margin:0 8px;padding:12px 14px 14px;border:1.5px solid var(--sp-edge);border-top:0;border-radius:0 0 8px 8px;background:var(--sp-paper);box-shadow:inset 0 8px 10px -8px color-mix(in oklab,#000 40%,transparent);font-size:14px;line-height:1.5}
@media (prefers-reduced-motion:reduce){.sp-airtight-drawers-front,.sp-airtight-drawers-drawer::details-content,.sp-airtight-drawers-drawer[open]::details-content{transition:none}}
@media (forced-colors:active){.sp-airtight-drawers-pull{background:ButtonText}}
`;

export interface AirtightDrawersProps extends Omit<ComponentProps<'div'>, 'children'> {
  /** One entry per drawer, from the top. */
  items: readonly { title: string; content: ReactNode }[];
  /** Which drawers start open, counted from 0. */
  open?: readonly number[];
}

/**
 * An accordion built as a chest of airtight drawers. Push one shut and the air
 * it traps has to go somewhere: the next shut drawer comes out a little, then
 * sinks back.
 */
export function AirtightDrawers({ items, open = [0], className, ...props }: AirtightDrawersProps) {
  const root = useRef<HTMLDivElement>(null);
  const was = useRef(items.map((_, index) => open.includes(index)));

  const toggled = (index: number, isOpen: boolean): void => {
    const changed = was.current[index] !== isOpen;
    was.current[index] = isOpen;
    if (!changed || isOpen || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const all = [...(root.current?.querySelectorAll<HTMLDetailsElement>(':scope > details') ?? [])];
    // Air takes the nearest shut drawer, the one below first.
    const near = all.map((drawer, at) => ({ drawer, far: Math.abs(at - index) + (at < index ? 0.5 : 0) }));
    const target = near.filter(({ drawer, far }) => far > 0 && !drawer.open).sort((a, b) => a.far - b.far)[0]?.drawer;
    // The pushed drawer seats first, with a thud. Then the air arrives next door.
    all[index]?.querySelector('summary')?.animate({ scale: ['1', '1', '0.96', '1.01', '1'], offset: [0, 0.3, 0.55, 0.8, 1] }, { duration: 340, delay: 40, easing: 'ease-out' });
    target?.animate(
      { [OUT]: ['0px', '22px', '19px', '0px', '2px', '0px'], offset: [0, 0.2, 0.36, 0.82, 0.91, 1] },
      { duration: 900, delay: 190, easing: 'cubic-bezier(.3,.1,.3,1)' },
    );
    target?.querySelector('summary')?.animate({ scale: ['1', '1.045', '1.04', '1', '1'], offset: [0, 0.2, 0.36, 0.82, 1] }, { duration: 900, delay: 190, easing: 'ease-in-out' });
  };

  return (
    <>
      <Style name="airtight-drawers">{css}</Style>
      <div {...props} ref={root} className={classes('sp sp-airtight-drawers', className)}>
        {items.map(({ title, content }, index) => (
          <details key={title} className="sp-airtight-drawers-drawer" style={{ zIndex: items.length - index }} open={open.includes(index)} onToggle={(event) => toggled(index, event.currentTarget.open)}>
            <summary className="sp-airtight-drawers-front">
              {title}
              <span className="sp-airtight-drawers-pull" aria-hidden="true" />
            </summary>
            <div className="sp-airtight-drawers-tray">{content}</div>
          </details>
        ))}
      </div>
    </>
  );
}
