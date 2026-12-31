'use client';

import { useState, type ComponentProps } from 'react';
import { vars } from '../kit/split.tsx';
import { Style, classes } from '../kit/style.tsx';

const css = `
.sp-fan-deck-columns{--way:1;width:min(100%,340px)}
[dir=rtl] .sp-fan-deck-columns{--way:-1}
.sp-fan-deck-columns-deck{position:relative;height:178px}
.sp-fan-deck-columns-title{position:absolute;bottom:8px;inset-inline-start:12px;font-weight:750;font-size:18px}
.sp-fan-deck-columns .sp-fan-deck-columns-blade{position:absolute;bottom:2px;inset-inline-end:0;display:flex;align-items:center;width:164px;height:36px;padding-inline:16px 36px;border:1.5px solid var(--sp-edge);border-radius:18px;background:var(--sp-card);font-size:14px;font-weight:700;white-space:nowrap;transform-origin:calc(50% + var(--way)*(50% - 18px)) 50%;rotate:calc(var(--angle)*var(--way));transition:rotate var(--sp-loose),background-color 160ms,color 160ms,border-color 160ms;box-shadow:0 2px 8px -3px color-mix(in oklab,#000 40%,transparent)}
.sp-fan-deck-columns .sp-fan-deck-columns-blade:hover{background:var(--sp-soft)}
.sp-fan-deck-columns .sp-fan-deck-columns-blade[aria-pressed=true]{z-index:1;background:var(--sp-ink);border-color:var(--sp-ink);color:var(--sp-paper)}
.sp-fan-deck-columns-rivet{position:absolute;z-index:2;bottom:12px;inset-inline-end:10px;width:16px;height:16px;border-radius:50%;background:var(--sp-tone);border:3px solid var(--sp-card);box-shadow:0 0 0 1.5px var(--sp-ink);pointer-events:none}
.sp-fan-deck-columns table{width:100%;border-collapse:collapse;font-size:14px}
.sp-fan-deck-columns :is(th,td){height:42px;padding:0 12px;border-top:1.5px solid var(--sp-line);text-align:start;font-weight:500}
.sp-fan-deck-columns td{width:164px;text-align:end;font-weight:750;font-variant-numeric:tabular-nums;font-size:16px}
.sp-fan-deck-columns thead{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}
.sp-fan-deck-columns-value{display:inline-block;min-width:74px;transform-origin:calc(50% + var(--way)*50%) 0}
.sp-fan-deck-columns-value[data-fresh]{animation:sp-fan-deck-columns-in var(--sp-loose) calc(var(--i)*55ms) both}
@keyframes sp-fan-deck-columns-in{from{rotate:calc(var(--way)*80deg);opacity:0}40%{opacity:1}}
@media (prefers-reduced-motion:reduce){.sp-fan-deck-columns-blade{transition:none!important}.sp-fan-deck-columns-value[data-fresh]{animation:none}}
@media (forced-colors:active){.sp-fan-deck-columns .sp-fan-deck-columns-blade[aria-pressed=true]{border-width:4px}}
`;

export interface FanDeckColumnsProps extends Omit<ComponentProps<'div'>, 'children' | 'title'> {
  /** What the rows are. Stands beside the fan and names the table. */
  title: string;
  /** The columns that take turns. Up to four. */
  columns: readonly string[];
  /** One row each, with a value for every column. */
  rows: readonly { name: string; values: readonly string[] }[];
}

/**
 * A narrow table whose spare columns are the blades of a paint fan, riveted at
 * one corner. Swing a blade down flat and its values turn into every row.
 */
export function FanDeckColumns({ title, columns, rows, className, ...props }: FanDeckColumnsProps) {
  const [shown, setShown] = useState({ column: 0, times: 0 });
  const spare = columns.map((_, index) => index).filter((index) => index !== shown.column);
  return (
    <>
      <Style name="fan-deck-columns">{css}</Style>
      <div {...props} className={classes('sp sp-fan-deck-columns', className)}>
        <div className="sp-fan-deck-columns-deck">
          <span className="sp-fan-deck-columns-title" aria-hidden="true">
            {title}
          </span>
          {columns.map((column, index) => (
            <button
              key={column}
              type="button"
              className="sp-fan-deck-columns-blade"
              aria-pressed={shown.column === index}
              style={vars({ '--angle': `${shown.column === index ? 0 : (spare.indexOf(index) + 1) * 27}deg` })}
              onClick={() => shown.column !== index && setShown({ column: index, times: shown.times + 1 })}
            >
              {column}
            </button>
          ))}
          <span className="sp-fan-deck-columns-rivet" aria-hidden="true" />
        </div>
        <table aria-label={title}>
          <thead>
            <tr>
              <th scope="col">{title}</th>
              <th scope="col">{columns[shown.column]}</th>
            </tr>
          </thead>
          <tbody>
            {rows.map(({ name, values }, index) => (
              <tr key={name}>
                <th scope="row">{name}</th>
                <td>
                  <span key={shown.times} className="sp-fan-deck-columns-value" data-fresh={shown.times > 0 || undefined} style={vars({ '--i': index })}>
                    {values[shown.column]}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
