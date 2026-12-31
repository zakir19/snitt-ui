'use client';

import { useState, type ComponentProps } from 'react';
import { hash } from '../kit/random.ts';
import { vars } from '../kit/split.tsx';
import { Style, classes } from '../kit/style.tsx';

const css = `
.sp-spine-out-filter{display:grid;gap:10px;width:min(100%,340px)}
.sp-spine-out-filter input{width:100%;min-height:42px;padding:0 14px;border:1.5px solid var(--sp-edge);border-radius:10px;background:var(--sp-card)}
.sp-spine-out-filter-count{font-size:13px;color:var(--sp-quiet)}
.sp-spine-out-filter-shelf{display:grid}
.sp-spine-out-filter-book{position:relative;height:44px;padding-block:2px;perspective:500px;transition:height var(--sp-move),padding var(--sp-move);transition-delay:calc(var(--i)*18ms)}
.sp-spine-out-filter-face{display:flex;align-items:center;justify-content:space-between;gap:10px;height:40px;padding-inline:14px 12px;border-radius:7px;border-inline-start:var(--thick) solid var(--cover);background:var(--sp-card);white-space:nowrap;overflow:clip;font-size:14px;transition:rotate var(--sp-move),opacity 180ms 120ms;transition-delay:calc(var(--i)*18ms),calc(var(--i)*18ms)}
.sp-spine-out-filter-author{color:var(--sp-quiet);font-size:13px;overflow:clip;text-overflow:ellipsis}
.sp-spine-out-filter-face b{font-weight:600}
.sp-spine-out-filter-face mark{background:var(--sp-tone-soft);color:inherit;border-radius:3px;box-shadow:0 2px 0 var(--sp-tone)}
.sp-spine-out-filter-spine{position:absolute;inset-inline:0;top:50%;height:var(--thick);translate:0 -50%;border-radius:2px;background:var(--cover);opacity:0;scale:.6 1;transition:opacity 120ms,scale var(--sp-pop)}
.sp-spine-out-filter-book[data-out]{height:calc(var(--thick) + 4px);padding-block:2px}
.sp-spine-out-filter-book[data-out] .sp-spine-out-filter-face{rotate:x -90deg;opacity:0;transition-delay:calc(var(--i)*18ms),calc(var(--i)*18ms + 90ms)}
.sp-spine-out-filter-book[data-out] .sp-spine-out-filter-spine{opacity:1;scale:1;transition-delay:calc(var(--i)*18ms + 160ms)}
@media (prefers-reduced-motion:reduce){.sp-spine-out-filter-book,.sp-spine-out-filter-face,.sp-spine-out-filter-spine{transition:none!important}}
@media (forced-colors:active){.sp-spine-out-filter-spine{background:CanvasText}.sp-spine-out-filter-face{border:1px solid CanvasText}}
`;

export interface SpineOutFilterProps extends Omit<ComponentProps<'div'>, 'children'> {
  /** What stands on the shelf. */
  items: readonly { title: string; detail: string }[];
  /** Name of the search field. */
  label?: string;
  /** How many match. `{shown}`, `{all}` and `{hidden}` are filled in. */
  count?: string;
}

const marked = (text: string, query: string) => {
  const at = query ? text.toLowerCase().indexOf(query) : -1;
  if (at < 0) return text;
  return (
    <>
      {text.slice(0, at)}
      <mark>{text.slice(at, at + query.length)}</mark>
      {text.slice(at + query.length)}
    </>
  );
};

/** A filtered list that hides nothing: what does not match turns edge on and stands as a thin spine, where it was. */
export function SpineOutFilter({ items, label = 'Search the shelf', count = '{shown} of {all} shown, {hidden} turned edge on', className, ...props }: SpineOutFilterProps) {
  const [query, setQuery] = useState('');
  const find = query.trim().toLowerCase();
  const matches = items.map(({ title, detail }) => `${title} ${detail}`.toLowerCase().includes(find));
  const shown = matches.filter(Boolean).length;
  return (
    <>
      <Style name="spine-out-filter">{css}</Style>
      <div {...props} className={classes('sp sp-spine-out-filter', className)}>
        <input type="search" aria-label={label} placeholder={label} value={query} onChange={(event) => setQuery(event.target.value)} />
        <p className="sp-spine-out-filter-count" role="status">
          {count.replace('{shown}', String(shown)).replace('{all}', String(items.length)).replace('{hidden}', String(items.length - shown))}
        </p>
        <ul className="sp-spine-out-filter-shelf">
          {items.map(({ title, detail }, index) => (
            <li
              key={title}
              className="sp-spine-out-filter-book"
              data-out={!matches[index] || undefined}
              aria-hidden={!matches[index] || undefined}
              // Each book has its own thickness and cloth, so the spines can be told apart.
              style={vars({ '--i': index, '--thick': `${4 + Math.round(hash(index, 3) * 4)}px`, '--cover': `color-mix(in oklab,var(--sp-ink) ${Math.round(28 + hash(index, 7) * 62)}%,var(--sp-paper))` })}
            >
              <div className="sp-spine-out-filter-face">
                <b>{marked(title, find)}</b>
                <span className="sp-spine-out-filter-author">{marked(detail, find)}</span>
              </div>
              <span className="sp-spine-out-filter-spine" />
            </li>
          ))}
        </ul>
      </div>
    </>
  );
}
