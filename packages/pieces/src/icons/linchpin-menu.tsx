'use client';

import { useState, type ComponentProps } from 'react';
import { Style, classes } from '../kit/style.tsx';

// The pin resists for a moment before it comes free.
const PULL = 'linear(0,.07 18%,.1 36%,.13 42%,.55 66%,1)';

const css = `
.sp-linchpin-menu{display:inline-grid;place-items:center;width:var(--size);height:var(--size);border-radius:22%;background:var(--sp-card);color:var(--sp-ink);transition:scale var(--sp-press)}
.sp-linchpin-menu:active{scale:.94}
.sp-linchpin-menu svg{width:68%;height:68%;overflow:visible;fill:none;stroke:currentColor;stroke-width:3.5;stroke-linecap:round}
[dir=rtl] .sp-linchpin-menu svg{scale:-1 1}
.sp-linchpin-menu-top{transform-origin:10px 15px;transition:translate 240ms var(--sp-out),rotate 240ms var(--sp-out)}
.sp-linchpin-menu-low{transform-origin:10px 33px;transition:translate 240ms var(--sp-out),rotate 240ms var(--sp-out)}
.sp-linchpin-menu-pin{transition:translate 260ms var(--sp-out) 90ms,opacity 120ms 90ms}
.sp-linchpin-menu-head{stroke:var(--sp-tone);stroke-width:3;opacity:0;scale:0;transform-origin:41.5px 24px;transition:scale 160ms,opacity 160ms}
.sp-linchpin-menu[aria-expanded=true] .sp-linchpin-menu-pin{translate:34px 0;opacity:0;transition:translate 420ms ${PULL},opacity 110ms 320ms}
.sp-linchpin-menu[aria-expanded=true] .sp-linchpin-menu-head{opacity:1;scale:1;transition:scale var(--sp-pop),opacity 80ms}
.sp-linchpin-menu[aria-expanded=true] .sp-linchpin-menu-top{translate:4px -1px;rotate:45deg;transition:translate var(--sp-loose) 210ms,rotate var(--sp-loose) 210ms}
.sp-linchpin-menu[aria-expanded=true] .sp-linchpin-menu-low{translate:4px 1px;rotate:-45deg;transition:translate var(--sp-loose) 250ms,rotate var(--sp-loose) 250ms}
@media (prefers-reduced-motion:reduce){.sp-linchpin-menu *,.sp-linchpin-menu[aria-expanded] *{transition:none}.sp-linchpin-menu{transition:none}}
`;

export interface LinchpinMenuProps extends ComponentProps<'button'> {
  /** Width and height in pixels. */
  size?: number;
  /** Name of the button for screen readers. */
  label?: string;
  /** Whether it starts open. */
  defaultOpen?: boolean;
  /** Called when a press opens or closes it. */
  onOpenChange?: (open: boolean) => void;
}

/** A menu button held together by a linchpin: pull the middle bar out and the other two drop into a cross. */
export function LinchpinMenu({ size = 48, label = 'Menu', defaultOpen = false, onOpenChange, onClick, className, style, ...props }: LinchpinMenuProps) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <>
      <Style name="linchpin-menu">{css}</Style>
      <button
        {...props}
        type="button"
        aria-label={label}
        aria-expanded={open}
        className={classes('sp sp-linchpin-menu', className)}
        style={{ ['--size' as string]: `${size}px`, ...style }}
        onClick={(event) => {
          onClick?.(event);
          setOpen(!open);
          onOpenChange?.(!open);
        }}
      >
        <svg viewBox="0 0 48 48" aria-hidden="true">
          <path className="sp-linchpin-menu-top" d="M10 15h28" />
          <g className="sp-linchpin-menu-pin">
            <path d="M10 24h28" />
            <circle className="sp-linchpin-menu-head" cx="41.5" cy="24" r="4" />
          </g>
          <path className="sp-linchpin-menu-low" d="M10 33h28" />
        </svg>
      </button>
    </>
  );
}
