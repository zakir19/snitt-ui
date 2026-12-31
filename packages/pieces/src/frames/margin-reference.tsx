'use client';

import { useState, type ComponentProps, type KeyboardEvent, type ReactNode } from 'react';
import { vars } from '../kit/split.tsx';
import { Style, classes } from '../kit/style.tsx';

const css = `
.sp-margin-reference{--m:26px;--row:58px;width:min(100%,440px)}
.sp-margin-reference-caption{margin-block-end:10px;font-weight:650}
.sp-margin-reference-map{position:relative;padding:var(--m);background:var(--sp-card);border:1.5px solid var(--sp-ink)}
.sp-margin-reference table{width:100%;table-layout:fixed;border-collapse:collapse;outline:1.5px solid var(--sp-ink)}
.sp-margin-reference td{height:var(--row);padding:0;border:1px solid var(--sp-line)}
.sp-margin-reference td button{display:block;width:100%;height:100%;padding:2px 1px;font-size:12.5px;line-height:1.2;overflow-wrap:break-word;transition:background-color 140ms}
.sp-margin-reference td button[aria-pressed=true]{background:var(--sp-tone-soft);font-weight:700;box-shadow:inset 0 0 0 2px var(--sp-tone)}
.sp-margin-reference td button:focus-visible{outline-offset:-4px}
.sp-margin-reference-names{position:absolute;display:flex;font-size:12px;font-weight:600;color:var(--sp-quiet)}
.sp-margin-reference-names span{flex:1;display:grid;place-items:center}
.sp-margin-reference-across{inset-inline:var(--m);height:var(--m)}
.sp-margin-reference-down{inset-block:var(--m);width:var(--m);flex-direction:column}
/* The neatline: a map border ticked off in black and white, one stretch per square. */
.sp-margin-reference-ticks{position:absolute;height:4px;inset-inline:var(--m);background:repeating-linear-gradient(90deg,var(--sp-ink) 0 calc(100%/var(--n)/2),transparent 0 calc(100%/var(--n)))}
.sp-margin-reference-rule{position:absolute;width:4px;inset-block:var(--m);background:repeating-linear-gradient(var(--sp-ink) 0 calc(var(--row)/2),transparent 0 var(--row))}
.sp-margin-reference-marker{position:absolute;z-index:1;overflow:clip;border-radius:5px;background:var(--sp-tone);color:var(--sp-on-tone);font-size:15px;font-weight:800;transition:translate var(--sp-move),opacity 160ms}
.sp-margin-reference-marker b{display:grid;place-items:center;transition:translate var(--sp-move)}
.sp-margin-reference-marker[data-axis=across]{top:2px;height:calc(var(--m) - 4px);inset-inline-start:var(--m);width:calc((100% - var(--m)*2)/var(--n));translate:calc(var(--at)*100%) 0}
.sp-margin-reference-marker[data-axis=down]{inset-inline-start:2px;width:calc(var(--m) - 4px);top:var(--m);height:var(--row);translate:0 calc(var(--at)*100%)}
[dir=rtl] .sp-margin-reference-marker[data-axis=across]{translate:calc(var(--at)*-100%) 0}
/* The marker is a window on the margin: the name in it moves the other way, so it always shows what it is over. */
.sp-margin-reference-strip{display:flex;height:100%}
[data-axis=across] b{flex:0 0 100%;translate:calc(var(--at)*-100%) 0}
[dir=rtl] [data-axis=across] b{translate:calc(var(--at)*100%) 0}
[data-axis=down] .sp-margin-reference-strip{display:block}
[data-axis=down] b{height:var(--row);translate:0 calc(var(--at)*-100%)}
@media (prefers-reduced-motion:reduce){.sp-margin-reference-marker,.sp-margin-reference-marker b{transition:none}}
@media (forced-colors:active){.sp-margin-reference td button[aria-pressed=true]{outline:3px solid Highlight;outline-offset:-4px}.sp-margin-reference-marker{border:1px solid}}
`;

export interface MarginReferenceProps extends ComponentProps<'div'> {
  /** What the table shows. It names the table. */
  label: string;
  /** Rows of squares, all equally long. An empty string is an empty square. */
  cells: readonly (readonly ReactNode[])[];
}

const column = (index: number): string => String.fromCharCode(65 + index);

/** A table with a map margin. Two markers slide along the edges and name the square you are on with a letter and a number. */
export function MarginReference({ label, cells, className, ...props }: MarginReferenceProps) {
  const [[row, col], setAt] = useState<readonly [number, number]>([0, 0]);
  const rows = cells.length;
  const cols = cells[0]?.length ?? 0;

  const walk = (event: KeyboardEvent<HTMLTableElement>): void => {
    const forward = getComputedStyle(event.currentTarget).direction === 'rtl' ? -1 : 1;
    const step = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -forward], ArrowRight: [0, forward] }[event.key];
    if (!step) return;
    event.preventDefault();
    const next = event.currentTarget.rows[Math.min(rows - 1, Math.max(0, row + step[0]!))]?.cells[Math.min(cols - 1, Math.max(0, col + step[1]!))];
    next?.querySelector('button')?.focus();
  };

  return (
    <>
      <Style name="margin-reference">{css}</Style>
      <div {...props} className={classes('sp sp-margin-reference', className)}>
        <p className="sp-margin-reference-caption">{label}</p>
        <div className="sp-margin-reference-map" style={vars({ '--n': cols })}>
          {['top', 'bottom'].map((side) => (
            <div key={side} className="sp-margin-reference-names sp-margin-reference-across" style={{ [side]: 0 }} aria-hidden="true">
              {cells[0]?.map((_, index) => <span key={index}>{column(index)}</span>)}
            </div>
          ))}
          {['insetInlineStart', 'insetInlineEnd'].map((side) => (
            <div key={side} className="sp-margin-reference-names sp-margin-reference-down" style={{ [side]: 0 }} aria-hidden="true">
              {cells.map((_, index) => <span key={index}>{index + 1}</span>)}
            </div>
          ))}
          <span className="sp-margin-reference-ticks" style={{ top: 'calc(var(--m) - 5px)' }} />
          <span className="sp-margin-reference-ticks" style={{ bottom: 'calc(var(--m) - 5px)' }} />
          <span className="sp-margin-reference-rule" style={{ insetInlineStart: 'calc(var(--m) - 5px)' }} />
          <span className="sp-margin-reference-rule" style={{ insetInlineEnd: 'calc(var(--m) - 5px)' }} />
          <span className="sp-margin-reference-marker" data-axis="across" style={vars({ '--at': col })} aria-hidden="true">
            <span className="sp-margin-reference-strip">
              {cells[0]?.map((_, index) => <b key={index}>{column(index)}</b>)}
            </span>
          </span>
          <span className="sp-margin-reference-marker" data-axis="down" style={vars({ '--at': row })} aria-hidden="true">
            <span className="sp-margin-reference-strip">
              {cells.map((_, index) => <b key={index}>{index + 1}</b>)}
            </span>
          </span>
          <table aria-label={label} onKeyDown={walk}>
            <tbody>
              {cells.map((line, r) => (
                <tr key={r}>
                  {line.map((cell, c) => (
                    <td key={c}>
                      <button
                        type="button"
                        tabIndex={r === row && c === col ? 0 : -1}
                        aria-pressed={r === row && c === col}
                        onPointerEnter={() => setAt([r, c])}
                        onFocus={() => setAt([r, c])}
                        onClick={() => setAt([r, c])}
                      >
                        <span className="sp-sr">{`${column(c)}${r + 1}: `}</span>
                        {cell || <span className="sp-sr">empty</span>}
                      </button>
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}
