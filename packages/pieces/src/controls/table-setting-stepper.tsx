'use client';

import { useState, type ComponentProps } from 'react';
import { Style, classes } from '../kit/style.tsx';
import { vars } from '../kit/split.tsx';

const me = '.sp-table-setting-stepper';
const [MOST, SEAT] = [10, 50];

// lint-ok: physical - a table seen from above is laid out from its middle
const css = `
${me}{display:grid;justify-items:center;gap:14px;width:272px}
${me}-room{position:relative;width:272px;height:176px;direction:ltr}
${me}-table{position:absolute;left:4px;top:52px;width:264px;height:72px;background:var(--sp-soft);border:2px solid var(--sp-ink);transition:clip-path var(--sp-settle)}
${me}-top{position:absolute;left:4px;top:52px;width:264px;height:72px;pointer-events:none}
${me}-edge{position:absolute;top:0;height:72px;width:22px;border:2px solid var(--sp-ink);transition:translate var(--sp-settle)}
${me}-edge:first-child{left:0;border-right:0;border-radius:14px 0 0 14px;background:var(--sp-soft)}
${me}-edge:last-child{right:0;border-left:0;border-radius:0 14px 14px 0;background:var(--sp-soft)}
${me}-seat{position:absolute;left:119px;width:34px;height:40px;translate:var(--x) 0;transition:translate var(--sp-settle),opacity 160ms}
${me}-seat[data-side=top]{top:10px;--away:-24px;--turn:-14deg}
${me}-seat[data-side=under]{top:126px;--away:24px;--turn:14deg;scale:1 -1}
/* A chair that is not taken stands pushed out, turned and gone. */
${me}-chair{position:absolute;inset:0;translate:0 var(--away);rotate:var(--turn);opacity:0;transition:translate 240ms ease-in,rotate 240ms ease-in,opacity 180ms 60ms}
${me}-seat[data-on] ${me}-chair{translate:0 0;rotate:0deg;opacity:1;transition:translate var(--sp-loose) 20ms,rotate var(--sp-loose) 20ms,opacity 80ms}
${me}-chair::before{content:'';position:absolute;left:0;top:0;width:34px;height:9px;border-radius:9px 9px 3px 3px;background:var(--sp-ink)}
${me}-chair::after{content:'';position:absolute;left:3px;top:12px;width:28px;height:26px;border:2px solid var(--sp-ink);border-radius:6px;background:var(--sp-card)}
${me}-plate{position:absolute;left:5px;width:24px;height:24px;border:2px solid var(--sp-tone);border-radius:50%;background:radial-gradient(circle,transparent 5px,var(--sp-line) 6px 7px,transparent 8px),var(--sp-card);top:46px;scale:0;transition:scale 140ms}
${me}-seat[data-side=under] ${me}-plate{top:46px}
${me}-seat[data-on] ${me}-plate{scale:1;transition:scale var(--sp-loose) 220ms}
${me}-row{display:grid;grid-template-columns:1fr auto;gap:10px;align-items:center;width:100%}
${me}-count{grid-column:1/-1;text-align:center;font-size:18px;font-weight:700;font-variant-numeric:tabular-nums}
${me} button{min-height:44px;padding:0 16px;border:1.5px solid var(--sp-edge);border-radius:10px;background:var(--sp-card);font-weight:600;transition:scale var(--sp-press)}
${me} button:first-of-type{border-color:var(--sp-ink);background:var(--sp-ink);color:var(--sp-paper)}
${me} button:active:not([aria-disabled=true]){scale:.96}
${me} button[aria-disabled=true]{border-color:var(--sp-line);background:var(--sp-soft);color:var(--sp-quiet);cursor:default}
@media (prefers-reduced-motion:reduce){${me}-edge,${me}-table,${me}-seat{transition:none}${me}-chair,${me}-seat[data-on] ${me}-chair{translate:0 0;rotate:0deg;transition:opacity 150ms}${me}-plate,${me}-seat[data-on] ${me}-plate,${me} button{transition:none}}
@media (forced-colors:active){${me}-chair::before{background:CanvasText;forced-color-adjust:none}${me}-chair::after,${me}-table,${me}-edge,${me}-plate{border-color:CanvasText}}
`;

export interface TableSettingStepperProps extends Omit<ComponentProps<'div'>, 'defaultValue' | 'onChange'> {
  /** What one chair stands for, in the plural. */
  label?: string;
  /** Words on the button that adds one. */
  addText?: string;
  /** Name of the button that takes one away. */
  removeText?: string;
  /** Where it starts. */
  defaultValue?: number;
  /** Highest number, 10 at most. */
  max?: number;
  /** Called with the new number. */
  onValueChange?: (value: number) => void;
}

/**
 * A guest stepper seen from above. Each plus pulls another chair up to the
 * table, which draws out to make room, and minus pushes a chair away.
 */
export function TableSettingStepper({ label = 'Guests', addText = 'Add a guest', removeText = 'Remove a guest', defaultValue = 4, max = MOST, onValueChange, className, ...props }: TableSettingStepperProps) {
  const limit = Math.min(MOST, max);
  const [value, setValue] = useState(Math.min(limit, Math.max(1, defaultValue)));
  const columns = Math.ceil(value / 2);
  const width = columns * SEAT + 14;
  // Each end of the table slides in from where the longest table would end.
  const tuck = (264 - width) / 2;

  const step = (by: number): void => {
    const next = Math.min(limit, Math.max(1, value + by));
    if (next === value) return;
    setValue(next);
    onValueChange?.(next);
  };

  return (
    <>
      <Style name="table-setting-stepper">{css}</Style>
      <div role="group" aria-label={label} {...props} className={classes('sp sp-table-setting-stepper', className)}>
        <div className="sp-table-setting-stepper-room" aria-hidden="true">
          <span className="sp-table-setting-stepper-table" style={{ clipPath: `inset(0 ${tuck + 18}px)` }} />
          <span className="sp-table-setting-stepper-top">
            <span className="sp-table-setting-stepper-edge" style={{ translate: `${tuck}px 0` }} />
            <span className="sp-table-setting-stepper-edge" style={{ translate: `${-tuck}px 0` }} />
          </span>
          {Array.from({ length: MOST }, (_, index) => {
            const column = Math.floor(index / 2);
            // Seats not yet in use wait at the end of the table, where they will be pulled up from.
            const place = Math.min(column, columns - (index < value ? 1 : 0));
            const x = (place - (columns - 1) / 2) * SEAT;
            return (
              <span key={index} className="sp-table-setting-stepper-seat" data-side={index % 2 ? 'under' : 'top'} data-on={index < value || undefined} style={vars({ '--x': `${x}px` })}>
                <span className="sp-table-setting-stepper-chair" />
                <span className="sp-table-setting-stepper-plate" />
              </span>
            );
          })}
        </div>
        <output className="sp-table-setting-stepper-count">{`${label}: ${value}`}</output>
        <div className="sp-table-setting-stepper-row">
          <button type="button" aria-disabled={value >= limit} onClick={() => step(1)}>
            {addText}
          </button>
          <button type="button" aria-label={removeText} aria-disabled={value <= 1} onClick={() => step(-1)}>
            −
          </button>
        </div>
      </div>
    </>
  );
}
