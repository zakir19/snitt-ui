'use client';

import { useState, type ComponentProps, type KeyboardEvent, type PointerEvent } from 'react';
import { spotOn } from '../kit/pointer.ts';
import { extent, formatNumber, linear, nice } from '../kit/scale.ts';
import { line } from '../kit/shape.ts';
import { vars } from '../kit/split.tsx';
import { Style, classes } from '../kit/style.tsx';

// lint-ok: physical - a book is bound on the left, and the chart reads left to right
const css = `
.sp-thumbed-pages{display:grid;grid-template-columns:1fr 46px;width:100%;margin:0;color:var(--sp-ink);direction:ltr;font-variant-numeric:tabular-nums}
.sp-thumbed-pages-book{position:relative;height:264px;margin-left:8px;perspective:2800px}
.sp-thumbed-pages-pile{position:absolute;inset-block:3px;width:14px;background:repeating-linear-gradient(90deg,var(--sp-edge) 0 1px,var(--sp-card) 1px 3px);transition:scale var(--sp-move)}
.sp-thumbed-pages-pile[data-side=read]{right:100%;transform-origin:100%;border-radius:4px 0 0 4px}
.sp-thumbed-pages-pile[data-side=left]{left:100%;transform-origin:0;border-radius:0 4px 4px 0}
.sp-thumbed-pages-leaf{position:absolute;inset:0;display:grid;grid-template-rows:auto 1fr auto auto;gap:6px;padding:14px 14px 10px 18px;background:var(--sp-card);border:1px solid var(--sp-line);border-radius:2px 8px 8px 2px;transform-origin:0 50%;backface-visibility:hidden;transition:rotate 460ms cubic-bezier(.45,.05,.3,1) var(--d),background-color 300ms var(--d),visibility 0s calc(var(--d) + 460ms)}
.sp-thumbed-pages-leaf::before{content:'';position:absolute;inset-block:0;left:0;width:14px;background:linear-gradient(90deg,var(--sp-line),transparent)}
.sp-thumbed-pages-leaf[data-turned]{visibility:hidden;rotate:y -100deg;background-color:var(--sp-soft)}
.sp-thumbed-pages-leaf:not([data-turned]){transition:rotate 460ms cubic-bezier(.45,.05,.3,1) var(--d),background-color 300ms var(--d)}
.sp-thumbed-pages-leaf>:not(.sp-thumbed-pages-plot),.sp-thumbed-pages-level{transition:opacity 140ms var(--d)}
.sp-thumbed-pages-leaf[data-turned]>:not(.sp-thumbed-pages-plot),.sp-thumbed-pages-leaf[data-turned] .sp-thumbed-pages-level{opacity:0}
.sp-thumbed-pages-head{display:flex;justify-content:space-between;align-items:baseline;gap:8px}
.sp-thumbed-pages-head b{font-size:22px;letter-spacing:-.02em}
.sp-thumbed-pages-head span{font-size:13px;color:var(--sp-quiet)}
.sp-thumbed-pages-head strong{font-size:15px;color:var(--sp-ink)}
.sp-thumbed-pages-plot{position:relative;min-height:0;margin-left:24px}
.sp-thumbed-pages-plot svg{position:absolute;inset:0;width:100%;height:100%;overflow:visible;fill:none;stroke-linejoin:round;stroke-linecap:round}
.sp-thumbed-pages-plot path{vector-effect:non-scaling-stroke}
.sp-thumbed-pages-level{position:absolute;inset-inline:0;border-top:1px solid var(--sp-line)}
.sp-thumbed-pages-level span{position:absolute;right:100%;margin-right:6px;translate:0 -50%;font-size:12px;color:var(--sp-quiet)}
.sp-thumbed-pages-days{display:flex;justify-content:space-between;margin-left:24px;font-size:12px;color:var(--sp-quiet)}
.sp-thumbed-pages-under{min-height:18px;font-size:12px;color:var(--sp-quiet)}
.sp-thumbed-pages-under i{display:inline-block;width:14px;height:2px;margin-right:6px;vertical-align:middle;background:var(--sp-quiet);opacity:.45}
.sp-thumbed-pages-edge{position:relative;display:grid;grid-template-rows:repeat(12,22px);margin-left:14px;touch-action:none;cursor:grab;user-select:none}
.sp-thumbed-pages-edge:active{cursor:grabbing}
.sp-thumbed-pages-edge span{display:flex;align-items:center;justify-content:center;width:30px;margin-block:1px;border-radius:0 7px 7px 0;background:var(--sp-soft);color:var(--sp-ink);font-size:12px;translate:var(--x) 0;transition:translate var(--sp-press),background-color 120ms,color 120ms}
.sp-thumbed-pages-edge span[data-on]{background:var(--sp-ink);color:var(--sp-paper);font-weight:700}
@media (prefers-reduced-motion:reduce){.sp-thumbed-pages-leaf,.sp-thumbed-pages-leaf:not([data-turned]),.sp-thumbed-pages-pile,.sp-thumbed-pages-edge span{transition:none}}
@media (forced-colors:active){.sp-thumbed-pages-edge span[data-on]{forced-color-adjust:none;background:CanvasText;color:Canvas}}
`;

export interface Leaf {
  /** The month, in full. */
  name: string;
  /** One number per day. */
  days: readonly number[];
}

export interface ThumbedPagesProps extends Omit<ComponentProps<'figure'>, 'children'> {
  /** What the curves show, in words. */
  label: string;
  /** One page per month, oldest first, twelve at most. */
  months: readonly Leaf[];
  /** What a value counts, such as “orders”. */
  unit: string;
  /** The page that lies open at first. */
  open?: number;
}

const ROW = 22;
const total = (leaf: Leaf): number => leaf.days.reduce((sum, value) => sum + value, 0);

/** A bound year of daily curves. Run a thumb down the page edge and the months riffle past, each showing faintly through the next. */
export function ThumbedPages({ label, months, unit, open = 0, className, ...props }: ThumbedPagesProps) {
  const last = months.length - 1;
  const [page, setPage] = useState({ now: open, was: open });
  const [grip, setGrip] = useState<{ x: number } | null>(null);
  const domain = nice([0, extent(months.flatMap((leaf) => [...leaf.days]))[1]], { count: 3, zero: true });
  const up = linear(domain, [100, 0]);
  const path = (leaf: Leaf): string => line(leaf.days.map((value, day) => [(day / Math.max(1, leaf.days.length - 1)) * 100, up(value)]));

  const turn = (to: number): void => {
    const now = Math.max(0, Math.min(last, to));
    setPage((old) => (old.now === now ? old : { now, was: old.now }));
  };
  const thumb = (event: PointerEvent, from: { x: number }): void => {
    // Down the edge picks the month. A sideways pull turns pages too.
    const { x, y } = spotOn(event.currentTarget, event);
    turn(Math.floor(y / ROW + (x - from.x) / 14));
  };
  const keys = (event: KeyboardEvent): void => {
    const to = { ArrowDown: page.now + 1, ArrowRight: page.now + 1, ArrowUp: page.now - 1, ArrowLeft: page.now - 1, PageDown: page.now + 3, PageUp: page.now - 3, Home: 0, End: last }[event.key];
    if (to === undefined) return;
    event.preventDefault();
    turn(to);
  };
  /** How long a leaf waits, so that they leave one after another in the order the thumb met them. */
  const wait = (index: number): number => {
    const { now, was } = page;
    const order = now > was ? index - was : was - 1 - index;
    return index >= Math.min(now, was) && index < Math.max(now, was) ? order * 55 : 0;
  };
  const current = months[page.now];

  return (
    <>
      <Style name="thumbed-pages">{css}</Style>
      <figure aria-label={label} {...props} className={classes('sp sp-thumbed-pages', className)}>
        <div className="sp-thumbed-pages-book" aria-hidden="true">
          <span className="sp-thumbed-pages-pile" data-side="read" style={{ scale: `${page.now / 11 / 1.75} 1` }} />
          <span className="sp-thumbed-pages-pile" data-side="left" style={{ scale: `${(last - page.now) / 11} 1` }} />
          {months.map((leaf, index) => {
            const before = months[index - 1];
            return (
              <div key={leaf.name} className="sp-thumbed-pages-leaf" data-turned={index < page.now || undefined} style={{ zIndex: months.length - index, ...vars({ '--d': `${wait(index)}ms` }) }}>
                <div className="sp-thumbed-pages-head">
                  <b>{leaf.name}</b>
                  <span>
                    <strong>{formatNumber(total(leaf))}</strong> {unit}
                  </span>
                </div>
                <div className="sp-thumbed-pages-plot">
                  {up.ticks(3).map((tick) => (
                    <div key={tick} className="sp-thumbed-pages-level" style={{ top: `${up(tick)}%` }}>
                      <span>{formatNumber(tick)}</span>
                    </div>
                  ))}
                  <svg viewBox="0 0 100 100" preserveAspectRatio="none">
                    {before && <path d={path(before)} stroke="var(--sp-quiet)" strokeWidth="1.500" opacity=".34" />}
                    <path d={path(leaf)} stroke="var(--sp-1)" strokeWidth="2.500" />
                  </svg>
                </div>
                <div className="sp-thumbed-pages-days">
                  <span>1</span>
                  <span>{`${unit} a day`}</span>
                  <span>{leaf.days.length}</span>
                </div>
                <div className="sp-thumbed-pages-under">
                  {before && (
                    <>
                      <i />
                      {before.name} shows through
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </div>
        <div
          className="sp-thumbed-pages-edge"
          data-grab=""
          role="slider"
          tabIndex={0}
          aria-orientation="vertical"
          aria-label={`${label}, month`}
          aria-valuemin={1}
          aria-valuemax={months.length}
          aria-valuenow={page.now + 1}
          aria-valuetext={current ? `${current.name}: ${formatNumber(total(current))} ${unit}` : ''}
          onKeyDown={keys}
          onPointerDown={(event) => {
            event.currentTarget.setPointerCapture(event.pointerId);
            const from = { x: spotOn(event.currentTarget, event).x };
            setGrip(from);
            thumb(event, from);
          }}
          onPointerMove={(event) => grip && thumb(event, grip)}
          onPointerUp={() => setGrip(null)}
          onPointerCancel={() => setGrip(null)}
        >
          {months.map((leaf, index) => {
            // The thumb presses its own tab in, and the two beside it a little.
            const near = grip ? Math.max(0, 3 - Math.abs(index - page.now)) * -2 : index === page.now ? 4 : 0;
            return (
              <span key={leaf.name} data-on={index === page.now || undefined} style={vars({ '--x': `${near}px` })}>
                {leaf.name.slice(0, 3)}
              </span>
            );
          })}
        </div>
        <div className="sp-sr">
          <table>
            <caption>{label}</caption>
            <thead>
              <tr>
                <th scope="col">Month</th>
                <th scope="col">{unit}</th>
                <th scope="col">Best day</th>
              </tr>
            </thead>
            <tbody>
              {months.map((leaf) => (
                <tr key={leaf.name}>
                  <th scope="row">{leaf.name}</th>
                  <td>{formatNumber(total(leaf))}</td>
                  <td>{formatNumber(Math.max(...leaf.days))}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </figure>
    </>
  );
}
