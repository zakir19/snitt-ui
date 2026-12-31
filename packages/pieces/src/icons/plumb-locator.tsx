import type { ComponentProps } from 'react';
import { Style, classes } from '../kit/style.tsx';
import { vars } from '../kit/split.tsx';

const TIME = 3200;
/** How wide it still swings at a moment from 0 to 1. */
const reach = (part: number): number => (part > 0.82 ? 0 : Math.exp(-1.6 * part) * (1 - (part / 0.82) ** 3));

// A bob on a thread goes round, not to and fro: across the picture, and nearer and farther.
const swing = Array.from({ length: 49 }, (_, index) => {
  const part = index / 48;
  const turn = part * Math.PI * 2 * 3;
  const wide = reach(part);
  return `${(part * 100).toFixed(2)}%{rotate:${(Math.sin(turn) * wide * 34).toFixed(2)}deg;scale:${(1 + Math.cos(turn) * wide * 0.14).toFixed(3)}}`;
}).join('');
const ring = Array.from({ length: 13 }, (_, index) => `${((index / 12) * 100).toFixed(2)}%{scale:${(0.3 + reach(index / 12) * 0.7).toFixed(3)}}`).join('');

const css = `
.sp-plumb-locator{display:inline-block;width:var(--size);aspect-ratio:1;color:var(--sp-ink)}
.sp-plumb-locator svg{width:100%;height:100%;overflow:visible;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}
.sp-plumb-locator-swing{transform-origin:32px -4px;animation:sp-plumb-locator-swing ${TIME}ms linear both}
.sp-plumb-locator-drop{animation:sp-plumb-locator-drop ${TIME}ms linear both}
.sp-plumb-locator-pin{fill:var(--sp-tone);stroke:var(--sp-tone)}
.sp-plumb-locator-thread{stroke:var(--sp-edge);stroke-width:1;animation:sp-plumb-locator-slack ${TIME}ms linear both}
.sp-plumb-locator-ring{stroke:var(--sp-tone);fill:var(--sp-tone);fill-opacity:.14;stroke-width:1.2;transform-origin:32px 56px;scale:.3;animation:sp-plumb-locator-ring ${TIME}ms linear both}
.sp-plumb-locator-pulse{stroke:var(--sp-tone);stroke-width:1.2;transform-origin:32px 56px;opacity:0;animation:sp-plumb-locator-pulse 900ms ${TIME - 250}ms var(--sp-out)}
.sp-plumb-locator-nail{fill:var(--sp-edge);stroke:none;animation:sp-plumb-locator-slack ${TIME}ms linear both;opacity:0}
.sp-plumb-locator-spot{fill:var(--sp-ink);stroke:none}
@keyframes sp-plumb-locator-swing{${swing}}
@keyframes sp-plumb-locator-ring{${ring}}
@keyframes sp-plumb-locator-drop{0%,80%{translate:0 -9px;animation-timing-function:cubic-bezier(.5,0,1,.6)}89%{translate:0 0;animation-timing-function:cubic-bezier(.2,.6,.4,1)}94%{translate:0 -2.5px;animation-timing-function:cubic-bezier(.6,0,.8,.4)}100%{translate:0 0}}
@keyframes sp-plumb-locator-slack{0%,86%{opacity:1}95%,100%{opacity:0}}
.sp-plumb-locator-thread{opacity:0}
@keyframes sp-plumb-locator-pulse{from{opacity:1;scale:.4}to{opacity:0;scale:1.3}}
@media (prefers-reduced-motion:reduce){.sp-plumb-locator *{animation:none!important}}
@media (forced-colors:active){.sp-plumb-locator-pin{fill:CanvasText;stroke:CanvasText}}
`;

export interface PlumbLocatorProps extends ComponentProps<'span'> {
  /** Width and height in pixels. */
  size?: number;
  /** What it says to screen readers. */
  label?: string;
}

/** A map pin that looks for a place like a plumb bob: it circles on its thread, comes to rest and touches the spot. */
export function PlumbLocator({ size = 48, label = 'Location', className, style, ...props }: PlumbLocatorProps) {
  return (
    <>
      <Style name="plumb-locator">{css}</Style>
      <span role="img" aria-label={label} {...props} className={classes('sp sp-plumb-locator', className)} style={{ ...vars({ '--size': `${size}px` }), ...style }}>
        <svg viewBox="0 0 64 64" aria-hidden="true">
          <ellipse className="sp-plumb-locator-ring" cx="32" cy="56" rx="27" ry="7" />
          <ellipse className="sp-plumb-locator-pulse" cx="32" cy="56" rx="27" ry="7" />
          <ellipse className="sp-plumb-locator-spot" cx="32" cy="56" rx="2.600" ry="1.200" />
          <circle className="sp-plumb-locator-nail" cx="32" cy="-4" r="1.800" />
          <g className="sp-plumb-locator-swing">
            <path className="sp-plumb-locator-thread" d="M32 -4v31" />
            <g className="sp-plumb-locator-drop">
              <path className="sp-plumb-locator-pin" d="M32 56C29 50 21 45 21 38a11 11 0 0 1 22 0c0 7-8 12-11 18Z" />
              <circle cx="32" cy="38" r="4" fill="var(--sp-card)" stroke="none" />
            </g>
          </g>
        </svg>
      </span>
    </>
  );
}
