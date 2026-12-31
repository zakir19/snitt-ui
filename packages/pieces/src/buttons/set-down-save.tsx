'use client';

import { useState, type ComponentProps } from 'react';
import { Style, classes } from '../kit/style.tsx';

const css = `
.sp-set-down-save{position:relative;display:block;width:240px;height:64px;padding:0;border-radius:16px;font-size:18px;font-weight:700}
.sp-set-down-save-bed{position:absolute;inset:0;border-radius:16px;background:var(--sp-soft);box-shadow:inset 0 2px 4px rgb(0 0 0/.18)}
.sp-set-down-save-shadow{position:absolute;inset:6px;border-radius:12px;background:#000;opacity:0;scale:1;filter:blur(1px);transition:opacity 260ms,filter 260ms,scale 260ms,translate 260ms}
.sp-set-down-save-plate{position:absolute;inset:4px;display:grid;place-items:center;padding:0 10px;overflow:hidden;white-space:nowrap;text-overflow:ellipsis;border-radius:12px;background:var(--sp-card);color:var(--sp-ink);border:1px solid transparent;box-shadow:inset 0 0 0 1.5px var(--sp-edge);transition:translate var(--sp-settle),background-color 200ms,color 200ms}
.sp-set-down-save[data-dirty] .sp-set-down-save-plate{translate:0 -18px;background:var(--sp-tone);color:var(--sp-on-tone);box-shadow:inset 0 -3px 0 rgb(0 0 0/.25)}
.sp-set-down-save[data-dirty]:hover .sp-set-down-save-plate{translate:0 -20px}
.sp-set-down-save[data-dirty]:active .sp-set-down-save-plate{translate:0 -14px;transition:translate var(--sp-press)}
.sp-set-down-save[data-dirty] .sp-set-down-save-shadow{opacity:.24;scale:.92 1;translate:0 1px;filter:blur(7px)}
.sp-set-down-save-dust{position:absolute;inset:0;overflow:visible;pointer-events:none;fill:none;stroke:var(--sp-quiet);stroke-width:2.500;stroke-linecap:round}
.sp-set-down-save-dust path{stroke-dasharray:1 2;stroke-dashoffset:1;opacity:0}
.sp-set-down-save-plate>*{grid-area:1/1;max-width:100%;overflow:hidden;text-overflow:ellipsis}
.sp-set-down-save-was{opacity:0}
.sp-set-down-save[data-landed] .sp-set-down-save-word{animation:sp-set-down-save-now 1ms 190ms both}
.sp-set-down-save[data-landed] .sp-set-down-save-was{animation:sp-set-down-save-was 1ms 190ms both}
@keyframes sp-set-down-save-now{0%{opacity:0}100%{opacity:1}}
@keyframes sp-set-down-save-was{0%{opacity:1}100%{opacity:0}}
.sp-set-down-save[data-landed] .sp-set-down-save-plate{animation:sp-set-down-save-land 520ms both}
.sp-set-down-save[data-landed] .sp-set-down-save-shadow{animation:sp-set-down-save-close 190ms cubic-bezier(.6,0,.9,.5) both}
.sp-set-down-save[data-landed] .sp-set-down-save-bed{animation:sp-set-down-save-give 300ms 190ms}
.sp-set-down-save[data-landed] .sp-set-down-save-dust path{animation:sp-set-down-save-dust 480ms var(--sp-out) 190ms}
@keyframes sp-set-down-save-land{0%{translate:0 -18px;background:var(--sp-tone);color:var(--sp-on-tone);animation-timing-function:cubic-bezier(.6,0,1,.6)}36%{translate:0 0;scale:1 1;background:var(--sp-card);color:var(--sp-ink)}46%{translate:0 2px;scale:1.05 .84}62%{translate:0 -3px;scale:.99 1.04}78%{translate:0 1px;scale:1.01 .98}100%{translate:0 0;scale:1}}
@keyframes sp-set-down-save-close{from{opacity:.24;scale:.92 1;filter:blur(7px)}to{opacity:.3;scale:1;filter:blur(1px)}}
@keyframes sp-set-down-save-give{35%{translate:0 4px}65%{translate:0 -1px}}
@keyframes sp-set-down-save-dust{0%{opacity:1;stroke-dashoffset:1}100%{opacity:0;stroke-dashoffset:-1}}
@media (prefers-reduced-motion:reduce){.sp-set-down-save-plate,.sp-set-down-save-shadow{transition:opacity 150ms,background-color 150ms,color 150ms}.sp-set-down-save[data-landed] :is(.sp-set-down-save-plate,.sp-set-down-save-shadow,.sp-set-down-save-bed,.sp-set-down-save-dust path){animation:none}.sp-set-down-save[data-landed] .sp-set-down-save-word{animation-delay:0s}.sp-set-down-save[data-landed] .sp-set-down-save-was{animation:none}}
@media (forced-colors:active){.sp-set-down-save-plate{border-color:ButtonText}.sp-set-down-save[data-dirty] .sp-set-down-save-plate{border-color:Highlight}}
`;

export interface SetDownSaveProps extends Omit<ComponentProps<'button'>, 'children'> {
  /** Whether there are changes that are not saved yet. */
  dirty?: boolean;
  /** What it says while there are. */
  label?: string;
  /** What it says once everything is down. */
  saved?: string;
  /** Called when the changes are to be saved. */
  onSave?: () => void;
}

/**
 * A save button that shows unsaved work as weight not yet set down: the label
 * floats above it and casts a shadow. Saving drops it flush with a soft thud.
 */
export function SetDownSave({ dirty = false, label = 'Save changes', saved = 'All saved', onSave, onClick, className, type = 'button', ...props }: SetDownSaveProps) {
  // The thud belongs to the change from floating to saved, not to a page that loads saved.
  const [was, setWas] = useState({ dirty, landed: false });
  if (was.dirty !== dirty) setWas({ dirty, landed: !dirty });

  return (
    <>
      <Style name="set-down-save">{css}</Style>
      <button
        {...props}
        type={type}
        className={classes('sp sp-set-down-save', className)}
        data-dirty={dirty || undefined}
        data-landed={(!dirty && was.landed) || undefined}
        aria-disabled={!dirty}
        onClick={(event) => {
          onClick?.(event);
          if (dirty) onSave?.();
        }}
      >
        <span className="sp-set-down-save-bed" aria-hidden="true" />
        <span className="sp-set-down-save-shadow" aria-hidden="true" />
        <span className="sp-set-down-save-plate">
          <span className="sp-set-down-save-word">{dirty ? label : saved}</span>
          {/* The old words ride down with the plate and only change when it lands. */}
          {!dirty && was.landed && (
            <span className="sp-set-down-save-was" aria-hidden="true">
              {label}
            </span>
          )}
        </span>
        <svg className="sp-set-down-save-dust" width="240" height="64" viewBox="0 0 240 64" aria-hidden="true">
          <path d="M0 58Q-8 58-18 52M0 46L-12 42M240 58Q248 58 258 52M240 46L252 42" pathLength={1} />
        </svg>
        <span role="status" className="sp-sr">
          {!dirty && was.landed ? saved : ''}
        </span>
      </button>
    </>
  );
}
