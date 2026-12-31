'use client';

import { useState, type ComponentProps, type ReactNode } from 'react';
import { Style, classes } from '../kit/style.tsx';
import { vars } from '../kit/split.tsx';

const css = `
.sp-pane-parent-check{min-width:0;width:min(100%,300px);margin:0;border:0;padding:0}
.sp-pane-parent-check label{display:flex;align-items:center;min-height:44px}
.sp-pane-parent-check input{position:absolute;opacity:0}
.sp-pane-parent-check-all{gap:16px;margin-block-end:12px;font-size:17px;font-weight:650}
.sp-pane-parent-check-window{display:grid;flex:none;grid-template-columns:1fr 1fr;grid-auto-rows:31px;gap:4px;width:72px;padding:4px;border-radius:8px;background:var(--sp-ink)}
.sp-pane-parent-check-glass{position:relative;border-radius:2px;background:var(--sp-card);perspective:90px;box-shadow:inset 3px 3px 0 var(--sp-soft)}
.sp-pane-parent-check-glass:last-child:nth-child(odd){grid-column:span 2}
.sp-pane-parent-check-leaf{position:absolute;inset:0;border-radius:2px;background:linear-gradient(135deg,transparent 46%,rgb(255 255 255/.34) 46% 58%,transparent 58%),var(--sp-tone);transform-origin:0 50%;transform:rotateY(-105deg);opacity:0;backface-visibility:hidden;transition:transform 260ms cubic-bezier(.5,0,.7,.4),opacity 80ms 190ms}
.sp-pane-parent-check-glass:nth-child(even) .sp-pane-parent-check-leaf{transform-origin:100% 50%;transform:rotateY(105deg)}
.sp-pane-parent-check-glass[data-on] .sp-pane-parent-check-leaf{transform:rotateY(0deg);opacity:1;transition:transform var(--sp-loose) var(--wait),opacity 60ms var(--wait)}
.sp-pane-parent-check-list{margin-inline-start:35px;border-inline-start:0}
.sp-pane-parent-check-item{gap:12px}
.sp-pane-parent-check-box{position:relative;flex:none;width:22px;height:22px;border:2px solid var(--sp-edge);border-radius:5px;perspective:70px;transition:border-color 160ms}
.sp-pane-parent-check-box .sp-pane-parent-check-leaf{inset:2px;background:var(--sp-tone)}
.sp-pane-parent-check-box .sp-pane-parent-check-leaf::after{content:'';position:absolute;inset:0;margin:auto;width:5px;height:10px;border:solid var(--sp-on-tone);border-width:0 2px 2px 0;translate:0 -1px;rotate:45deg}
.sp-pane-parent-check input:checked+.sp-pane-parent-check-box{border-color:var(--sp-ink)}
.sp-pane-parent-check input:checked+.sp-pane-parent-check-box .sp-pane-parent-check-leaf{transform:rotateY(0deg);opacity:1;transition:transform var(--sp-pop),opacity 60ms}
.sp-pane-parent-check input:focus-visible+span{outline:2px solid var(--sp-ring);outline-offset:3px}
.sp-pane-parent-check-glass[data-near]{outline:2px solid var(--sp-ring);outline-offset:0}
.sp-pane-parent-check:disabled{opacity:.5}
@media (prefers-reduced-motion:reduce){.sp-pane-parent-check .sp-pane-parent-check-leaf{transform:none!important;transition:opacity 150ms!important}}
@media (forced-colors:active){.sp-pane-parent-check-window{border:2px solid CanvasText}.sp-pane-parent-check-glass{border:1px solid CanvasText}.sp-pane-parent-check-leaf{background:Highlight;forced-color-adjust:none}}
`;

export interface PaneParentCheckProps extends Omit<ComponentProps<'fieldset'>, 'onChange' | 'defaultValue'> {
  /** Name of the whole group, shown beside the window. */
  label: ReactNode;
  /** One checkbox, and one pane, each. Four reads best. */
  options: readonly { value: string; label: ReactNode }[];
  /** Ticked at the start. */
  defaultValue?: readonly string[];
  /** Called with everything that is ticked. */
  onValueChange?: (value: string[]) => void;
}

/**
 * A group checkbox drawn as a small window with a pane for every child, so a
 * mixed group shows exactly which ones are on.
 */
export function PaneParentCheck({ label, options, defaultValue = [], onValueChange, className, ...props }: PaneParentCheckProps) {
  const [value, setValue] = useState<readonly string[]>(defaultValue);
  const [near, setNear] = useState<number>();
  const all = options.every((option) => value.includes(option.value));
  const some = options.some((option) => value.includes(option.value));

  const choose = (next: string[]): void => {
    setValue(next);
    onValueChange?.(next);
  };

  return (
    <>
      <Style name="pane-parent-check">{css}</Style>
      <fieldset {...props} className={classes('sp sp-pane-parent-check', className)}>
        <label className="sp-pane-parent-check-all">
          <input
            type="checkbox"
            checked={all}
            ref={(input) => {
              if (input) input.indeterminate = some && !all;
            }}
            onChange={() => choose(all ? [] : options.map((option) => option.value))}
          />
          <span className="sp-pane-parent-check-window" aria-hidden="true">
            {options.map((option, index) => (
              <span key={option.value} className="sp-pane-parent-check-glass" data-on={value.includes(option.value) || undefined} data-near={near === index || undefined}>
                <span className="sp-pane-parent-check-leaf" style={vars({ '--wait': `${index * 70}ms` })} />
              </span>
            ))}
          </span>
          {label}
        </label>
        <div className="sp-pane-parent-check-list">
          {options.map((option, index) => (
            <label
              key={option.value}
              className="sp-pane-parent-check-item"
              // Points out which pane belongs to the row you are on.
              onPointerEnter={() => setNear(index)}
              onPointerLeave={() => setNear(undefined)}
              onFocus={() => setNear(index)}
              onBlur={() => setNear(undefined)}
            >
              <input
                type="checkbox"
                value={option.value}
                checked={value.includes(option.value)}
                onChange={(event) => choose(options.map((item) => item.value).filter((item) => (item === option.value ? event.target.checked : value.includes(item))))}
              />
              <span className="sp-pane-parent-check-box" aria-hidden="true">
                <span className="sp-pane-parent-check-leaf" />
              </span>
              {option.label}
            </label>
          ))}
        </div>
      </fieldset>
    </>
  );
}
