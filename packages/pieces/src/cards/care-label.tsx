'use client';

import { useRef, useState, type ComponentProps, type PointerEvent, type ReactNode } from 'react';
import { scaleOf } from '../kit/pointer.ts';
import { vars } from '../kit/split.tsx';
import { Style, classes } from '../kit/style.tsx';

const css = `
.sp-care-label{--s:1;position:relative;width:292px;max-width:100%;height:252px;overflow:clip;overflow-clip-margin:4px}
[dir=rtl] .sp-care-label{--s:-1}
.sp-care-label-card{position:absolute;z-index:1;inset-block:0;inset-inline-start:0;width:172px;display:flex;flex-direction:column;padding:12px;border-radius:14px;background:var(--sp-card);border:1px solid var(--sp-line)}
.sp-care-label-art{flex:1;min-height:0;border-radius:8px;background:var(--sp-soft);display:grid;place-items:center;overflow:hidden}
.sp-care-label-art>svg{width:100%;height:100%}
.sp-care-label-text{display:grid;gap:2px;padding-top:10px;font-size:13px;color:var(--sp-quiet)}
.sp-care-label-text strong{font-size:15px;color:var(--sp-ink)}
.sp-care-label-seam{position:absolute;z-index:2;top:34px;height:74px;inset-inline-start:167px;width:0;border-inline-start:2px dashed var(--sp-edge)}
.sp-care-label-tag{user-select:none;--slide:clamp(0,var(--p)*3,1);position:absolute;top:40px;inset-inline-start:172px;width:120px;height:62px;perspective:700px;perspective-origin:50% 100%;translate:calc(var(--s)*(var(--slide) - 1)*96px) 0;transition:translate var(--sp-move)}
.sp-care-label-leaf{position:absolute;inset-inline:0;top:0;height:62px;transform-style:preserve-3d;transform-origin:50% 0}
.sp-care-label-leaf .sp-care-label-leaf{top:62px;transform:translateZ(1px) rotateX(calc(180deg - var(--u)*180deg));transition:transform var(--sp-settle)}
.sp-care-label-face,.sp-care-label-back{position:absolute;inset:0;backface-visibility:hidden;background:var(--sp-card);border:1px solid var(--sp-edge);border-inline-start:0}
.sp-care-label-face{display:flex;flex-direction:column;justify-content:center;gap:3px;padding-inline:10px 24px;font-size:12px;line-height:1.25;color:var(--sp-ink);background:linear-gradient(rgb(0 0 0/.08),transparent 9px),repeating-linear-gradient(90deg,color-mix(in srgb,var(--sp-ink) 6%,transparent) 0 1px,transparent 1px 3px),repeating-linear-gradient(0deg,color-mix(in srgb,var(--sp-ink) 4%,transparent) 0 1px,transparent 1px 2px),var(--sp-card)}
.sp-care-label-face b{font-size:13px}
.sp-care-label-back{transform:rotateX(180deg);background:repeating-linear-gradient(0deg,var(--sp-line) 0 1px,transparent 1px 4px),var(--sp-soft)}
.sp-care-label-face::before{content:'';position:absolute;top:0;inset-inline:6px 4px;border-top:1px dashed var(--sp-edge)}
.sp-care-label-leaf:first-child>.sp-care-label-face::before{display:none}
.sp-care-label-tab{position:absolute;z-index:3;top:0;height:62px;inset-inline-end:-2px;width:24px;display:grid;place-items:center;background:var(--sp-tone);color:var(--sp-on-tone);border-radius:0;border-start-end-radius:5px;border-end-end-radius:5px;touch-action:none;transform:translateZ(6px)}
.sp-care-label-tab::before{content:'';position:absolute;inset:-4px -10px -4px -6px}
.sp-care-label-tab span{writing-mode:vertical-rl;font-size:12px;font-weight:700}
.sp-care-label-tab[data-grab]{cursor:grab}
.sp-care-label[data-drag] .sp-care-label-tab{cursor:grabbing}
.sp-care-label[data-open] .sp-care-label-leaf .sp-care-label-leaf{transition-delay:140ms}
.sp-care-label[data-open] .sp-care-label-leaf .sp-care-label-leaf .sp-care-label-leaf{transition-delay:330ms}
.sp-care-label:not([data-open]) .sp-care-label-leaf .sp-care-label-leaf{transition-duration:240ms;transition-delay:70ms}
.sp-care-label:not([data-open]) .sp-care-label-leaf .sp-care-label-leaf .sp-care-label-leaf{transition-delay:0ms}
.sp-care-label:not([data-open]) .sp-care-label-tag{transition-delay:230ms}
.sp-care-label[data-drag] :is(.sp-care-label-tag,.sp-care-label-leaf){transition:none}
@media (prefers-reduced-motion:reduce){.sp-care-label .sp-care-label-tag,.sp-care-label .sp-care-label-leaf{transition:none}}
`;

export interface CareLabelNote {
  /** A short heading on the leaf, such as “Fabric”. */
  title: string;
  /** One or two short lines under it. */
  text: ReactNode;
}

export interface CareLabelProps extends ComponentProps<'div'> {
  /** The card itself: a picture, a name, a price. */
  children: ReactNode;
  /** What the three leaves of the label say, from the top one down. */
  notes: readonly [CareLabelNote, CareLabelNote, CareLabelNote];
  /** The word woven on the tab that sticks out. */
  brand?: string;
  /** Name of the tab for screen readers. */
  label?: string;
}

const clamp = (value: number): number => Math.min(1, Math.max(0, value));

/** A card with a care label in its side seam. Drag it out and its folded leaves open one after another. */
export function CareLabel({ children, notes, brand = 'N&C', label = 'Care label', className, style, ...props }: CareLabelProps) {
  const [open, setOpen] = useState(false);
  /** How far out it is while a hand holds it. */
  const [held, setHeld] = useState<number | null>(null);
  const grab = useRef({ x: 0, from: 0, sign: 1, at: 0, moved: false });
  const p = held ?? (open ? 1 : 0);

  const down = (event: PointerEvent<HTMLButtonElement>): void => {
    if (event.button !== 0) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    const sign = getComputedStyle(event.currentTarget).direction === 'rtl' ? -1 : 1;
    grab.current = { x: event.clientX, from: p, sign, at: p, moved: false };
  };
  const move = (event: PointerEvent<HTMLButtonElement>): void => {
    if (!event.currentTarget.hasPointerCapture(event.pointerId)) return;
    const state = grab.current;
    const by = ((event.clientX - state.x) * state.sign) / scaleOf(event.currentTarget.parentElement);
    if (Math.abs(by) > 4) state.moved = true;
    if (!state.moved) return;
    state.at = clamp(state.from + by / 110);
    setHeld(state.at);
  };
  const up = (): void => {
    const state = grab.current;
    if (held === null) return;
    // A short pull is enough: from shut a third opens it, from open a third closes it.
    setOpen(state.from > 0.5 ? state.at > 0.7 : state.at > 0.3);
    setHeld(null);
  };

  const leaf = (index: number): ReactNode => {
    const note = notes[index];
    if (!note) return null;
    return (
      <div className="sp-care-label-leaf" style={index ? vars({ '--u': clamp(p * 3 - index) }) : undefined}>
        <div className="sp-care-label-face">
          <b>{note.title}</b>
          <span>{note.text}</span>
        </div>
        {index > 0 && <div className="sp-care-label-back" />}
        {leaf(index + 1)}
      </div>
    );
  };

  return (
    <>
      <Style name="care-label">{css}</Style>
      <div {...props} className={classes('sp sp-care-label', className)} style={{ ...vars({ '--p': p }), ...style }} data-open={open || undefined} data-drag={held === null ? undefined : ''}>
        <div className="sp-care-label-card">{children}</div>
        <div className="sp-care-label-seam" aria-hidden="true" />
        <div className="sp-care-label-tag">
          {leaf(0)}
          <button
            type="button"
            data-grab
            className="sp-care-label-tab"
            aria-expanded={open}
            aria-label={`${label}, ${brand}`}
            onPointerDown={down}
            onPointerMove={move}
            onPointerUp={up}
            onPointerCancel={up}
            onClick={() => {
              if (!grab.current.moved) setOpen(!open);
              grab.current.moved = false;
            }}
          >
            <span>{brand}</span>
          </button>
        </div>
      </div>
    </>
  );
}
