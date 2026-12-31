'use client';

import { useId, useState, type ComponentProps } from 'react';
import { vars } from '../kit/split.tsx';
import { Style, classes } from '../kit/style.tsx';

const RAIL = 20;

const css = `
.sp-snap-frame{display:grid;justify-items:center;gap:28px;width:min(100%,272px)}
.sp-snap-frame-frame{position:relative;width:100%;height:236px;margin:0;border-radius:3px;background:var(--sp-soft)}
.sp-snap-frame-track{position:absolute;inset:0;border:${RAIL}px solid transparent;border-radius:3px;background:light-dark(oklch(.56 .016 250),oklch(.27 .014 250)) border-box;box-shadow:inset 0 0 0 1px rgb(0 0 0/.3)}
.sp-snap-frame-track::before,.sp-snap-frame-track::after{content:'';position:absolute;inset:-${RAIL - 4}px;--coil:var(--sp-card) 0 2px,transparent 2px 5px;background:repeating-linear-gradient(90deg,var(--coil)) 50% 0/34px 8px no-repeat,repeating-linear-gradient(90deg,var(--coil)) 50% 100%/34px 8px no-repeat}
.sp-snap-frame-track::after{background:repeating-linear-gradient(0deg,var(--coil)) 0 50%/8px 34px no-repeat,repeating-linear-gradient(0deg,var(--coil)) 100% 50%/8px 34px no-repeat}
.sp-snap-frame-sheet{position:absolute;inset:${RAIL - 6}px;padding:18px 20px;background:var(--sp-card);display:flex;flex-direction:column;gap:6px;transition:rotate var(--sp-loose) 250ms,translate var(--sp-loose) 250ms,box-shadow 200ms;box-shadow:0 0 0 rgb(0 0 0/0)}
.sp-snap-frame-sheet strong{font-size:19px;margin-bottom:6px}
.sp-snap-frame-row{display:flex;justify-content:space-between;align-items:center;gap:10px;min-height:42px;border-top:1px solid var(--sp-line);font-size:14px}
.sp-snap-frame-row input{width:110px;min-height:34px;padding:0 9px;border-radius:7px;border:1.500px solid var(--sp-edge);text-align:end;font-size:14px}
.sp-snap-frame-rail{position:absolute;z-index:1;display:block;background:light-dark(oklch(.8 .012 250),oklch(.5 .016 250));transform:perspective(560px) rotateX(0deg);transition:transform 240ms linear(0,.06 20%,.3 45%,.68 65%,1 80%,.94 90%,1) calc(var(--i)*110ms),filter 200ms calc(var(--i)*110ms);pointer-events:none}
.sp-snap-frame-rail::after{content:'';position:absolute;inset:0;background:linear-gradient(var(--to),#fff9 0 14%,transparent 40% 72%,rgb(0 0 0/.22) 74% 80%,#fff6 82%,transparent)}
.sp-snap-frame-rail[data-side=top]{--to:to bottom;top:0;inset-inline:0;height:${RAIL}px;transform-origin:50% 0;clip-path:polygon(0 0,100% 0,calc(100% - ${RAIL}px) 100%,${RAIL}px 100%)}
.sp-snap-frame-rail[data-side=bottom]{--to:to top;bottom:0;inset-inline:0;height:${RAIL}px;transform-origin:50% 100%;clip-path:polygon(${RAIL}px 0,calc(100% - ${RAIL}px) 0,100% 100%,0 100%)}
.sp-snap-frame-rail[data-side=left]{--to:to right;top:0;bottom:0;left:0;width:${RAIL}px;transform-origin:0 50%;clip-path:polygon(0 0,100% ${RAIL}px,100% calc(100% - ${RAIL}px),0 100%);transform:perspective(560px) rotateY(0deg)} /* lint-ok: physical - the four sides of a frame */
.sp-snap-frame-rail[data-side=right]{--to:to left;top:0;bottom:0;right:0;width:${RAIL}px;transform-origin:100% 50%;clip-path:polygon(0 ${RAIL}px,100% 0,100% 100%,0 calc(100% - ${RAIL}px));transform:perspective(560px) rotateY(0deg)} /* lint-ok: physical - the four sides of a frame */
.sp-snap-frame[data-editing] .sp-snap-frame-rail{filter:brightness(.88);transition:transform var(--sp-loose) calc(var(--i)*110ms),filter 200ms calc(var(--i)*110ms)}
.sp-snap-frame[data-editing] .sp-snap-frame-rail[data-side=top]{transform:perspective(560px) rotateX(146deg)}
.sp-snap-frame[data-editing] .sp-snap-frame-rail[data-side=bottom]{transform:perspective(560px) rotateX(-146deg)}
.sp-snap-frame[data-editing] .sp-snap-frame-rail[data-side=left]{transform:perspective(560px) rotateY(-146deg)}
.sp-snap-frame[data-editing] .sp-snap-frame-rail[data-side=right]{transform:perspective(560px) rotateY(146deg)}
.sp-snap-frame[data-editing] .sp-snap-frame-sheet{rotate:-1.400deg;translate:0 -3px;box-shadow:0 10px 22px rgb(0 0 0/.22);transition-delay:440ms}
.sp-snap-frame button{min-height:42px;padding:0 20px;border-radius:10px;background:var(--sp-ink);color:var(--sp-paper);font-weight:600;font-size:14px;transition:scale var(--sp-press)}
.sp-snap-frame button:active{scale:.96}
@media (prefers-reduced-motion:reduce){.sp-snap-frame .sp-snap-frame-rail,.sp-snap-frame .sp-snap-frame-sheet,.sp-snap-frame button{transition:none}}
@media (forced-colors:active){.sp-snap-frame-rail{background:CanvasText}}
`;

export interface SnapFrameField {
  /** What the line is about. */
  label: string;
  /** What it says now. */
  value: string;
}

export interface SnapFrameProps extends Omit<ComponentProps<'form'>, 'onSubmit' | 'title'> {
  /** The heading of the card. */
  title: string;
  /** The lines that can be changed. */
  fields: readonly SnapFrameField[];
  /** Text of the button that opens the frame. */
  edit?: string;
  /** Text of the button that snaps it shut. */
  save?: string;
  /** Called with the new values when saved. */
  onSave?: (values: string[]) => void;
}

/** A card in a snap frame. Editing springs the four rails open one after another, saving snaps them shut again. */
export function SnapFrame({ title, fields, edit = 'Change', save = 'Save', onSave, className, ...props }: SnapFrameProps) {
  const [editing, setEditing] = useState(false);
  const [values, setValues] = useState(() => fields.map((field) => field.value));
  const id = useId();

  return (
    <>
      <Style name="snap-frame">{css}</Style>
      <form
        {...props}
        className={classes('sp sp-snap-frame', className)}
        data-editing={editing || undefined}
        onSubmit={(event) => {
          event.preventDefault();
          if (editing) onSave?.(values);
          setEditing(!editing);
        }}
      >
        <div className="sp-snap-frame-frame">
          <div className="sp-snap-frame-track" aria-hidden="true" />
          <div className="sp-snap-frame-sheet">
            <strong>{title}</strong>
            {fields.map((field, index) => (
              <div key={field.label} className="sp-snap-frame-row">
                <label htmlFor={editing ? `${id}${index}` : undefined}>{field.label}</label>
                {editing ? (
                  <input id={`${id}${index}`} value={values[index] ?? ''} onChange={(event) => setValues(values.map((old, at) => (at === index ? event.target.value : old)))} />
                ) : (
                  <b>{values[index]}</b>
                )}
              </div>
            ))}
          </div>
          {['top', 'right', 'bottom', 'left'].map((side, index) => (
            <span key={side} className="sp-snap-frame-rail" data-side={side} style={vars({ '--i': index })} aria-hidden="true" />
          ))}
        </div>
        <button type="submit">{editing ? save : edit}</button>
      </form>
    </>
  );
}
