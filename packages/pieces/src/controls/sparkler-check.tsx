'use client';

import { useState, type ComponentProps, type ReactNode } from 'react';
import { Style, classes } from '../kit/style.tsx';
import { vars } from '../kit/split.tsx';

const me = '.sp-sparkler-check';
const TICK = 'M15 33 L26 44 C33 29 44 17 58 8';
const RUN = 800;
// The short leg is this share of the whole tick.
const BEND = 0.25;

/** Where the burning point is after a share of the run. */
function at(when: number): readonly [number, number] {
  if (when < BEND) return [15 + (11 * when) / BEND, 33 + (11 * when) / BEND];
  const t = (when - BEND) / (1 - BEND);
  const curve = (a: number, b: number, c: number, d: number): number => a * (1 - t) ** 3 + 3 * b * t * (1 - t) ** 2 + 3 * c * t * t * (1 - t) + d * t ** 3;
  return [curve(26, 33, 44, 58), curve(44, 29, 17, 8)];
}

// A spit every tenth of the way, and a big last one where the point dies.
const SPITS = Array.from({ length: 11 }, (_, spit) => {
  const when = spit / 10;
  const [x, y] = at(when);
  const rays = spit === 10 ? 11 : 4;
  const lines = Array.from({ length: rays }, (_, ray) => {
    // The golden angle keeps one spit from repeating the one before it.
    const turn = (ray / rays) * Math.PI * 2 + spit * 2.4;
    const far = (spit === 10 ? 30 : 20) + ((ray * 11 + spit * 7) % 19);
    const point = (r: number): string => `${(x + Math.cos(turn) * r).toFixed(1)} ${(y + Math.sin(turn) * r).toFixed(1)}`;
    return `M${point(4)}L${point(far)}`;
  });
  return { wait: Math.round(when * RUN), lines };
});

// lint-ok: physical - a tick is drawn the same way in both directions
const css = `
${me}{--hot:light-dark(oklch(.74 .17 65),oklch(.93 .11 92));--ember:light-dark(oklch(.6 .21 35),oklch(.74 .18 50));display:inline-flex;align-items:center;gap:14px;min-height:80px;font-size:17px;font-weight:500}
${me}-box{position:relative;flex:none;width:80px;height:80px}
${me} input{position:absolute;inset:16px 24px 12px 8px;width:48px;height:52px;opacity:0}
${me} svg{position:absolute;inset:0;overflow:visible;pointer-events:none}
${me}-frame{stroke:var(--sp-edge);stroke-width:2.5;transition:stroke 200ms}
${me} input:checked~svg ${me}-frame{stroke:var(--sp-ink)}
${me} input:focus-visible~svg ${me}-frame{stroke:var(--sp-ring);stroke-width:3.5}
${me}-ink{stroke:var(--sp-ink);stroke-width:5;stroke-dasharray:1 2;stroke-dashoffset:1.04;transition:opacity 120ms,stroke-dashoffset 0s 120ms;opacity:0}
${me} input:checked~svg ${me}-ink{stroke-dashoffset:0;opacity:1;transition:none}
${me}-hot,${me}-ember,${me}-head,${me}-spit{opacity:0}
${me}[data-lit] ${me}-ink{animation:sp-sparkler-check-draw ${RUN}ms linear backwards}
${me}[data-lit] ${me}-ember{animation:sp-sparkler-check-draw ${RUN}ms linear backwards,sp-sparkler-check-cool 1100ms ${RUN}ms ease-in backwards}
${me}-ember{stroke:var(--ember);stroke-width:5.5;stroke-dasharray:1 2}
${me}-hot{stroke:var(--hot);stroke-width:4;stroke-dasharray:.28 2}
${me}[data-lit] ${me}-hot{animation:sp-sparkler-check-follow ${RUN * 1.28}ms linear}
${me}-head{offset-path:path('${TICK}');offset-rotate:0deg}
${me}[data-lit] ${me}-head{animation:sp-sparkler-check-run ${RUN}ms linear}
${me}-spit path{stroke:var(--hot);stroke-width:2;stroke-dasharray:.4 2}
${me}-spit path:nth-child(even){stroke:var(--ember)}
/* Each spark is a short dash that leaves the point, slows, and drops a little as it dies. */
${me}[data-lit] ${me}-spit{animation:sp-sparkler-check-fall 420ms var(--wait) ease-in}
${me}[data-lit] ${me}-spit path{animation:sp-sparkler-check-fly 420ms var(--wait) cubic-bezier(.2,.6,.4,1)}
@keyframes sp-sparkler-check-draw{from{stroke-dashoffset:1}to{stroke-dashoffset:0}}
@keyframes sp-sparkler-check-follow{from{stroke-dashoffset:.28;opacity:1}to{stroke-dashoffset:-1;opacity:1}}
@keyframes sp-sparkler-check-cool{from{opacity:1}to{opacity:0}}
@keyframes sp-sparkler-check-run{from{offset-distance:0%;opacity:1}to{offset-distance:100%;opacity:1}}
@keyframes sp-sparkler-check-fall{from{opacity:1}70%{opacity:1}to{opacity:0;translate:0 5px}}
@keyframes sp-sparkler-check-fly{from{stroke-dashoffset:.4}to{stroke-dashoffset:-.95}}
${me}-ember{opacity:0}
@media (prefers-reduced-motion:reduce){${me}[data-lit] ${me}-ink,${me}[data-lit] ${me}-ember,${me}[data-lit] ${me}-hot,${me}[data-lit] ${me}-head,${me}[data-lit] ${me}-spit,${me}[data-lit] ${me}-spit path{animation:none}}
@media (forced-colors:active){${me}-frame,${me}-ink,${me} input:checked~svg ${me}-frame{stroke:CanvasText}}
`;

export interface SparklerCheckProps extends Omit<ComponentProps<'input'>, 'type' | 'children'> {
  /** What gets ticked off. Stands beside the box and is its name. */
  children: ReactNode;
}

/**
 * A checkbox lit like a sparkler: a bright point draws the tick and spits
 * sparks, and the glowing trail cools behind it into ink.
 */
export function SparklerCheck({ children, className, onChange, ...props }: SparklerCheckProps) {
  // Only a tick made here burns. One that arrives ticked is already cold ink.
  const [lit, setLit] = useState(false);

  return (
    <>
      <Style name="sparkler-check">{css}</Style>
      <label className={classes('sp sp-sparkler-check', className)} data-lit={lit || undefined}>
        <span className="sp-sparkler-check-box">
          <input
            {...props}
            type="checkbox"
            onChange={(event) => {
              setLit(event.target.checked);
              onChange?.(event);
            }}
          />
          <svg viewBox="0 0 64 64" width="80" height="80" fill="none" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <rect className="sp-sparkler-check-frame" x="10" y="16" width="34" height="34" rx="8" />
            <path className="sp-sparkler-check-ink" d={TICK} pathLength="1" />
            <path className="sp-sparkler-check-ember" d={TICK} pathLength="1" />
            <path className="sp-sparkler-check-hot" d={TICK} pathLength="1" />
            {SPITS.map(({ wait, lines }) => (
              <g key={wait} className="sp-sparkler-check-spit" style={vars({ '--wait': `${wait}ms` })}>
                {lines.map((line) => (
                  <path key={line} d={line} pathLength="1" />
                ))}
              </g>
            ))}
            <g className="sp-sparkler-check-head">
              <circle r="9" fill="var(--hot)" opacity=".35" />
              <circle r="4" fill="var(--hot)" />
              <circle r="1.800" fill="#fff" />
            </g>
          </svg>
        </span>
        {children}
      </label>
    </>
  );
}
