'use client';

import { useId, useRef, useState, type ComponentProps, type PointerEvent, type ReactNode } from 'react';
import { useSize } from '../kit/live.ts';
import { scaleOf } from '../kit/pointer.ts';
import { vars } from '../kit/split.tsx';
import { Style, classes } from '../kit/style.tsx';

const css = `
.sp-pull-ellipsis{width:min(100%,304px);padding:18px 20px 22px;border-radius:16px;background:var(--sp-card);font-size:15px;line-height:24px}
.sp-pull-ellipsis-title{display:block;margin-bottom:8px;font-size:17px;font-weight:650}
.sp-pull-ellipsis-tab{position:relative;z-index:2;display:inline-flex;vertical-align:top;align-items:center;justify-content:center;gap:4px;width:40px;height:22px;margin-block:1px;margin-inline-start:6px;border-radius:7px;background:var(--sp-ink);color:var(--sp-paper);touch-action:none;cursor:grab;translate:0 calc(var(--h)*1px + min(var(--h),20)*1px);transition:translate var(--t) var(--ease)}
.sp-pull-ellipsis-tab::before{content:'';position:absolute;inset:-11px -4px}
.sp-pull-ellipsis-tab i{width:4px;height:4px;border-radius:50%;background:currentColor}
.sp-pull-ellipsis-feed{position:relative;height:calc(var(--h)*1px);transition:height var(--t) var(--ease)}
.sp-pull-ellipsis-paper{position:absolute;inset:0;overflow:clip}
.sp-pull-ellipsis-text>div{padding-bottom:10px}
.sp-pull-ellipsis-curl{position:absolute;inset-inline:0;bottom:0;height:min(26px,var(--h)*1px);background:linear-gradient(transparent,color-mix(in srgb,var(--sp-card) 40%,var(--sp-soft)) 60%,var(--sp-edge));opacity:clamp(0,var(--left)*4,.85);pointer-events:none}
.sp-pull-ellipsis-roller{position:absolute;inset-inline:-8px;top:100%;height:calc(11px + var(--left)*9px);border-radius:99px;background:repeating-linear-gradient(0deg,transparent 0 5px,color-mix(in srgb,var(--sp-ink) 14%,transparent) 5px 6px) 0 calc(var(--h)*1px),linear-gradient(var(--sp-edge),var(--sp-card) 38%,var(--sp-soft) 60%,var(--sp-edge));box-shadow:0 3px 6px rgb(0 0 0/.14);opacity:min(1,var(--h)/8);transition:opacity 160ms,height var(--t) var(--ease)}
.sp-pull-ellipsis{--t:440ms;--ease:cubic-bezier(.3,1.3,.5,1)}
.sp-pull-ellipsis[data-shut]{--t:300ms;--ease:cubic-bezier(.6,0,.3,1)}
.sp-pull-ellipsis[data-drag]{--t:0ms;user-select:none}
.sp-pull-ellipsis[data-drag] .sp-pull-ellipsis-tab{cursor:grabbing}
@media (prefers-reduced-motion:reduce){.sp-pull-ellipsis,.sp-pull-ellipsis[data-shut]{--t:0ms}.sp-pull-ellipsis-roller{transition:none}}
@media (forced-colors:active){.sp-pull-ellipsis-tab{border:1px solid ButtonText}.sp-pull-ellipsis-roller{border:1px solid CanvasText}}
`;

export interface PullEllipsisProps extends Omit<ComponentProps<'div'>, 'title'> {
  /** The heading of the summary. */
  title: ReactNode;
  /** The beginning, which is always shown. */
  children: ReactNode;
  /** The rest, fed out when the three dots are pulled down. */
  more: ReactNode;
  /** Name of the three dots for screen readers. */
  label?: string;
}

/** A cut-off summary whose three dots are a tab. Pull them down and the rest of the text unrolls from a roller. */
export function PullEllipsis({ title, children, more, label = 'Show the rest', className, style, ...props }: PullEllipsisProps) {
  const [open, setOpen] = useState(false);
  const [held, setHeld] = useState<number | null>(null);
  const text = useRef<HTMLDivElement>(null);
  const grab = useRef({ y: 0, from: 0, at: 0, moved: false });
  const full = useSize(text, { width: 0, height: 0 }).height;
  const h = held ?? (open ? full : 0);
  const id = useId();

  const down = (event: PointerEvent<HTMLButtonElement>): void => {
    if (event.button !== 0) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    grab.current = { y: event.clientY, from: h, at: h, moved: false };
  };
  const move = (event: PointerEvent<HTMLButtonElement>): void => {
    if (!event.currentTarget.hasPointerCapture(event.pointerId)) return;
    const state = grab.current;
    const by = (event.clientY - state.y) / scaleOf(event.currentTarget.parentElement);
    if (Math.abs(by) > 4) state.moved = true;
    if (!state.moved) return;
    // The roll resists a little, and stretches no further than a few pixels past its end.
    const want = state.from + by * 1.3;
    state.at = want > full ? full + Math.min(10, (want - full) * 0.15) : Math.max(0, want);
    setHeld(state.at);
  };
  const up = (): void => {
    const state = grab.current;
    if (held === null) return;
    // Let go early and it reels back.
    setOpen(state.from > 0 ? state.at > full * 0.8 : state.at > full * 0.55);
    setHeld(null);
  };

  return (
    <>
      <Style name="pull-ellipsis">{css}</Style>
      <div
        {...props}
        className={classes('sp sp-pull-ellipsis', className)}
        style={{ ...vars({ '--h': h, '--left': full ? Math.max(0, 1 - h / full) : 1 }), ...style }}
        data-shut={(held === null && !open) || undefined}
        data-drag={held === null ? undefined : ''}
      >
        <strong className="sp-pull-ellipsis-title">{title}</strong>
        <p>
          {children}
          <button
            type="button"
            data-grab
            className="sp-pull-ellipsis-tab"
            aria-label={label}
            aria-expanded={open}
            aria-controls={id}
            onPointerDown={down}
            onPointerMove={move}
            onPointerUp={up}
            onPointerCancel={up}
            onKeyDown={(event) => {
              if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
                event.preventDefault();
                setOpen(event.key === 'ArrowDown');
              }
            }}
            onClick={() => {
              if (!grab.current.moved) setOpen(!open);
              grab.current.moved = false;
            }}
          >
            <i />
            <i />
            <i />
          </button>
        </p>
        <div className="sp-pull-ellipsis-feed" id={id}>
          <div className="sp-pull-ellipsis-paper">
            <div ref={text} className="sp-pull-ellipsis-text">
              <div>{more}</div>
            </div>
          </div>
          <span className="sp-pull-ellipsis-curl" aria-hidden="true" />
          <span className="sp-pull-ellipsis-roller" aria-hidden="true" />
        </div>
      </div>
    </>
  );
}
