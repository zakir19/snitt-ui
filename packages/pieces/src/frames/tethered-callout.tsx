'use client';

import { useEffect, useRef, type ComponentProps, type ReactNode } from 'react';
import { useFrame } from '../kit/live.ts';
import { vars } from '../kit/split.tsx';
import { Style, classes } from '../kit/style.tsx';

/** How long the string is, and how far the note sits to the side of the anchor. */
const STRING = 74;
const LEAN = 26;

// lint-ok: physical - the anchor is a point on a picture, measured from its left edge
const css = `
.sp-tethered-callout{position:relative;padding-block-start:${STRING + 74}px}
.sp-tethered-callout-thing{position:relative}
.sp-tethered-callout-anchor{position:absolute;left:var(--x);top:var(--y);width:0;height:0}
.sp-tethered-callout-anchor::before{content:'';position:absolute;left:-7px;top:-7px;width:14px;height:14px;border-radius:50%;background:var(--sp-tone);border:3px solid var(--sp-card);box-shadow:0 0 0 1.5px var(--sp-tone)}
.sp-tethered-callout-anchor svg{position:absolute;left:0;top:0;width:1px;height:1px;overflow:visible;fill:none;stroke:var(--sp-ink);stroke-width:1.25;pointer-events:none}
.sp-tethered-callout-note{position:absolute;bottom:${STRING}px;left:${LEAN}px;width:max-content;max-width:190px;translate:-50% 0;transform-origin:50% 100%;padding:10px 14px;border-radius:14px;background:var(--sp-ink);color:var(--sp-paper);font-size:14px;font-weight:500;line-height:1.35;text-align:center}
.sp-tethered-callout-note::after{content:'';position:absolute;left:calc(50% - 5px);bottom:-6px;width:10px;height:7px;background:inherit;clip-path:polygon(0 0,100% 0,50% 100%)}
@media (forced-colors:active){.sp-tethered-callout-note{border:1px solid}}
`;

export interface TetheredCalloutProps extends ComponentProps<'div'> {
  /** The thing that is being explained. */
  children: ReactNode;
  /** What the note says. */
  note: ReactNode;
  /** Where on the thing the string is tied, in percent from its left and top edge. */
  at?: { x: number; y: number };
}

/** A note tied to what it explains by a fine string. Scroll and the note lags behind, the string pulls taut and tugs it along. */
export function TetheredCallout({ children, note, at = { x: 50, y: 50 }, className, ...props }: TetheredCalloutProps) {
  const anchor = useRef<HTMLSpanElement>(null);
  const card = useRef<HTMLSpanElement>(null);
  const string = useRef<SVGPathElement>(null);
  // Where the knot of the note is, seen from the anchor, and how fast it goes.
  const body = useRef({ x: LEAN, y: -STRING, vx: 0, vy: 0, top: null as number | null, left: 0 });

  const wake = useFrame(anchor, ({ delta, still }) => {
    const node = anchor.current;
    if (!node || !card.current || !string.current) return false;
    const state = body.current;
    const box = node.getBoundingClientRect();
    // The page moves the anchor, and the note stays where it was in the air.
    if (state.top !== null && !still) {
      state.y = Math.max(-STRING * 2, Math.min(-40, state.y - (box.top - state.top)));
      state.x -= box.left - state.left;
    }
    state.top = box.top;
    state.left = box.left;

    const steps = Math.ceil(delta / (1 / 240));
    for (let step = 0; step < steps; step += 1) {
      const dt = delta / steps;
      const length = Math.hypot(state.x, state.y) || 1;
      const stretch = Math.max(0, length - STRING);
      // Air holds it up and a breath to one side, the string only ever pulls.
      const ax = (LEAN - state.x) * 9 - (state.x / length) * stretch * 55 - state.vx * 3.2;
      const ay = -620 - (state.y / length) * stretch * 55 - state.vy * 3.2;
      state.vx += ax * dt;
      state.vy += ay * dt;
      state.x += state.vx * dt;
      state.y += state.vy * dt;
    }
    if (still) Object.assign(state, { x: LEAN, y: -STRING, vx: 0, vy: 0 });

    // Lift from the buoyancy stretches the string a little, which is its rest.
    const x = state.x;
    const y = state.y + 3;
    const slack = Math.max(0, STRING - Math.hypot(x, y));
    const tilt = Math.max(-16, Math.min(16, state.vx * 0.06 + (x - LEAN) * 0.25));
    card.current.style.translate = `calc(-50% + ${(x - LEAN).toFixed(2)}px) ${(y + STRING).toFixed(2)}px`;
    card.current.style.rotate = `${tilt.toFixed(2)}deg`;
    string.current.setAttribute('d', `M0 0C${(x * 0.1 - slack * 0.45).toFixed(1)} ${(y * 0.35 + slack * 0.3).toFixed(1)} ${(x * 0.9 + slack * 0.3).toFixed(1)} ${(y * 0.7 + slack * 0.35).toFixed(1)} ${x.toFixed(1)} ${(y + 5).toFixed(1)}`);
    return Math.abs(state.vx) + Math.abs(state.vy) > 1.5 || still;
  });

  useEffect(() => {
    const moved = (): void => {
      wake();
    };
    // Capture hears every box that scrolls, not only the page.
    document.addEventListener('scroll', moved, { capture: true, passive: true });
    window.addEventListener('resize', moved);
    return () => {
      document.removeEventListener('scroll', moved, { capture: true });
      window.removeEventListener('resize', moved);
    };
  }, [wake]);

  return (
    <>
      <Style name="tethered-callout">{css}</Style>
      <div {...props} className={classes('sp sp-tethered-callout', className)}>
        <div className="sp-tethered-callout-thing">
          {children}
          <span ref={anchor} className="sp-tethered-callout-anchor" style={vars({ '--x': `${at.x}%`, '--y': `${at.y}%` })}>
            <svg aria-hidden="true">
              <path ref={string} d={`M0 0L${LEAN} ${-STRING + 5}`} />
            </svg>
            <span ref={card} role="note" className="sp-tethered-callout-note">
              {note}
            </span>
          </span>
        </div>
      </div>
    </>
  );
}
