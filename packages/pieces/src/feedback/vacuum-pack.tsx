'use client';

import { useId, useRef, useState, type ComponentProps } from 'react';
import { createRandom } from '../kit/random.ts';
import { Style, classes } from '../kit/style.tsx';

const T = 1600;

const css = `
.sp-vacuum-pack{position:relative;width:min(100%,320px);padding:24px;border-radius:16px;background:var(--sp-card);isolation:isolate}
.sp-vacuum-pack h3{font-size:18px;font-weight:700;line-height:1.3;margin-bottom:10px}
.sp-vacuum-pack-line{display:block;width:fit-content;max-width:100%;line-height:1.3;margin-bottom:9px}
.sp-vacuum-pack h3 span{display:inline-block}
.sp-vacuum-pack-foot{display:flex;justify-content:flex-end;gap:8px;margin-top:14px}
.sp-vacuum-pack-button{position:relative;z-index:2;min-height:40px;padding:0 18px;border-radius:10px;background:var(--sp-ink);color:var(--sp-paper);font-weight:600;transition:scale var(--sp-press)}
.sp-vacuum-pack-button:active{scale:.95}
.sp-vacuum-pack[data-packed] .sp-vacuum-pack-button{background:var(--sp-soft);color:var(--sp-ink)}
.sp-vacuum-pack-film{position:absolute;inset:0;width:100%;height:100%;overflow:visible;pointer-events:none;z-index:1}
.sp-vacuum-pack[data-packed]{animation:sp-vacuum-pack-squeeze ${T}ms both}
.sp-vacuum-pack-sheet{opacity:0;transform-origin:50% 50%;animation:sp-vacuum-pack-suck ${T}ms both}
.sp-vacuum-pack-gloss{opacity:0;animation:sp-vacuum-pack-gloss ${T}ms both}
.sp-vacuum-pack-creases{opacity:0;animation:sp-vacuum-pack-crease ${T}ms both}
.sp-vacuum-pack-hug{transform-box:fill-box;transform-origin:50% 50%;animation:sp-vacuum-pack-hug ${T}ms both}
.sp-vacuum-pack-seal{animation:sp-vacuum-pack-seal ${T}ms both}
@keyframes sp-vacuum-pack-suck{0%{opacity:0;scale:1.1 1.14;rotate:-1.5deg}5%{opacity:1}12%{scale:1.1 1.12;rotate:1deg;animation-timing-function:cubic-bezier(.7,0,1,.6)}24%{scale:.98;rotate:0deg}29%{scale:1.012}34%{scale:1}68%{opacity:1}86%,100%{opacity:0;scale:1}}
.sp-vacuum-pack-shade{filter:blur(1px)}
.sp-vacuum-pack-bag{animation:sp-vacuum-pack-bag ${T}ms both}
.sp-vacuum-pack-taut{animation:sp-vacuum-pack-taut ${T}ms both}
@keyframes sp-vacuum-pack-taut{0%,14%{opacity:0}26%,100%{opacity:1}}
@keyframes sp-vacuum-pack-bag{0%,14%{opacity:1}26%,100%{opacity:0}}
.sp-vacuum-pack-slack{transform-box:fill-box;transform-origin:50% 50%;animation:sp-vacuum-pack-slack ${T}ms both}
@keyframes sp-vacuum-pack-slack{0%,10%{opacity:1;scale:1}24%,100%{opacity:0;scale:1.15 .2}}
@keyframes sp-vacuum-pack-gloss{0%{opacity:0}8%{opacity:.8}30%{opacity:.5}60%,100%{opacity:0}}
@keyframes sp-vacuum-pack-crease{0%,13%{opacity:0}24%{opacity:1}70%{opacity:1}90%,100%{opacity:0}}
@keyframes sp-vacuum-pack-hug{0%,12%{scale:1.1 1.3;animation-timing-function:cubic-bezier(.6,0,.9,.5)}25%{scale:.98 .93}33%,100%{scale:1}}
@keyframes sp-vacuum-pack-squeeze{0%,12%{scale:1}25%{scale:.955}36%{scale:.982}46%,100%{scale:.975}}
@keyframes sp-vacuum-pack-seal{0%,62%{opacity:0}82%,100%{opacity:1}}
@media (prefers-reduced-motion:reduce){.sp-vacuum-pack[data-packed]{animation:none}.sp-vacuum-pack-sheet,.sp-vacuum-pack-gloss,.sp-vacuum-pack-creases{display:none}.sp-vacuum-pack-button{transition:none}.sp-vacuum-pack-seal{animation:none}}
`;

interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** A fold in thin film: a slim blade from one point to another, lit on one side and shaded on the other. */
function fold(x: number, y: number, ex: number, ey: number, bend: number): string {
  const [mx, my] = [(x + ex) / 2, (y + ey) / 2 + bend];
  return `M${x.toFixed(1)} ${y.toFixed(1)}Q${mx.toFixed(1)} ${my.toFixed(1)} ${ex.toFixed(1)} ${ey.toFixed(1)}Q${mx.toFixed(1)} ${(my + 3.5).toFixed(1)} ${x.toFixed(1)} ${y.toFixed(1)}Z`;
}

/** The film pulled round one line: a ridge that hugs it, and folds running from its ends out to the sealed edge. */
function creases(box: Box, seed: number, width: number): { hug: string; folds: string } {
  const random = createRandom(seed + 7);
  const { x, y, w, h } = { x: box.x - 7, y: box.y - 3, w: box.w + 14, h: box.h + 6 };
  const r = Math.min(10, h / 2);
  // Only under the line and up its ends. A closed ring would read as a form field.
  const hug = `M${x} ${y + h * 0.35}Q${x} ${y + h} ${x + r} ${y + h}Q${x + w / 2} ${y + h - 2.5} ${x + w - r} ${y + h}Q${x + w} ${y + h} ${x + w} ${y + h * 0.35}`;
  let folds = '';
  for (const [from, to] of [
    [x + 1, 8],
    [x + w - 1, width - 8],
  ] as const) {
    // Not all the way every time: film gathers unevenly.
    const reach = Math.min(1, (26 + random() * 60) / Math.max(1, Math.abs(to - from)));
    const end = from + (to - from) * reach;
    folds += fold(from, y + 4, end, y - 4 - random() * 12, random() * 8 - 4);
    if (random() > 0.45) folds += fold(from, y + h - 4, from + (end - from) * 0.7, y + h + 4 + random() * 9, random() * 6 - 3);
  }
  return { hug, folds };
}

/** The slack in the loose film: a few long folds lying across it. */
function slack(width: number, height: number): string {
  const random = createRandom(5);
  return Array.from({ length: 9 }, (_, i) => {
    const y = (height * (i + 0.5)) / 9 + random() * 20 - 10;
    const x = random() * width * 0.55;
    return fold(x, y, x + width * (0.25 + random() * 0.3), y + random() * 50 - 25, random() * 36 - 18);
  }).join('');
}

/** The edge of the loose film, which does not lie flat until the air is gone. */
function baggy(width: number, height: number): string {
  return `M16 0Q${width * 0.3} -9 ${width * 0.55} 1T${width - 16} 0Q${width} 0 ${width} 16Q${width + 9} ${height * 0.35} ${width - 1} ${height * 0.6}T${width} ${height - 16}Q${width} ${height} ${width - 16} ${height}Q${width * 0.65} ${height + 9} ${width * 0.4} ${height - 1}T16 ${height}Q0 ${height} 0 ${height - 16}Q-9 ${height * 0.65} 1 ${height * 0.42}T0 16Q0 0 16 0Z`;
}

export interface VacuumPackProps extends ComponentProps<'div'> {
  /** Heading of the card. */
  heading: string;
  /** The lines of the card, one fact each. */
  lines: readonly string[];
  /** Text of the button. */
  action?: string;
  /** Text of the button once it is saved. */
  done?: string;
  /** Called when the card is saved. */
  onSave?: () => void;
}

/** Saving a card vacuum packs it: a loose film is sucked tight, creases round every line, clears, and leaves a sealed edge. */
export function VacuumPack({ heading, lines, action = 'Save', done = 'Saved', onSave, className, ...props }: VacuumPackProps) {
  const [pack, setPack] = useState<{ width: number; height: number; boxes: Box[] } | null>(null);
  const card = useRef<HTMLDivElement>(null);
  const id = useId();

  const press = (): void => {
    const root = card.current;
    if (pack || !root) return setPack(null);
    const boxes = [...root.querySelectorAll<HTMLElement>('[data-pack]')].map((el) => ({ x: el.offsetLeft, y: el.offsetTop, w: el.offsetWidth, h: el.offsetHeight }));
    setPack({ width: root.offsetWidth, height: root.offsetHeight, boxes });
    onSave?.();
  };

  return (
    <>
      <Style name="vacuum-pack">{css}</Style>
      <div {...props} ref={card} className={classes('sp sp-vacuum-pack', className)} data-packed={pack ? '' : undefined}>
        <h3>
          <span data-pack="">{heading}</span>
        </h3>
        {lines.map((line) => (
          <span key={line} data-pack="" className="sp-vacuum-pack-line">
            {line}
          </span>
        ))}
        <div className="sp-vacuum-pack-foot">
          <button type="button" className="sp-vacuum-pack-button" onClick={press}>
            {pack ? done : action}
          </button>
        </div>
        {pack && (
          <svg className="sp-vacuum-pack-film" viewBox={`0 0 ${pack.width} ${pack.height}`} aria-hidden="true">
            <linearGradient id={`${id}g`} x1="0" y1="0" x2="1" y2=".5">
              <stop offset=".38" stopColor="#fff" stopOpacity="0" />
              <stop offset=".46" stopColor="#fff" stopOpacity=".5" />
              <stop offset=".5" stopColor="#fff" stopOpacity="0" />
              <stop offset=".55" stopColor="#fff" stopOpacity=".35" />
              <stop offset=".62" stopColor="#fff" stopOpacity="0" />
            </linearGradient>
            <g className="sp-vacuum-pack-sheet">
              <path className="sp-vacuum-pack-bag" d={baggy(pack.width, pack.height)} fill="var(--sp-tone)" fillOpacity=".09" stroke="var(--sp-edge)" strokeWidth="1.5" />
              <rect className="sp-vacuum-pack-taut" width={pack.width} height={pack.height} rx="16" fill="var(--sp-tone)" fillOpacity=".07" stroke="var(--sp-edge)" />
              {/* The slack lies between the lines of text, never across a word. */}
              <mask id={`${id}m`} maskUnits="userSpaceOnUse" x="-20" y="-20" width={pack.width + 40} height={pack.height + 40}>
                <rect x="-20" y="-20" width={pack.width + 40} height={pack.height + 40} fill="#fff" />
                {pack.boxes.map((box, index) => (
                  <rect key={index} x={box.x - 4} y={box.y} width={box.w + 8} height={box.h} rx="4" fill="#000" />
                ))}
              </mask>
              <g className="sp-vacuum-pack-slack" mask={`url(#${id}m)`}>
                <path d={slack(pack.width, pack.height)} fill="var(--sp-ink)" opacity=".13" />
                <path d={slack(pack.width, pack.height)} fill="none" stroke="var(--sp-card)" strokeWidth="1.5" transform="translate(0 -2)" />
              </g>
              <rect className="sp-vacuum-pack-gloss" mask={`url(#${id}m)`} width={pack.width} height={pack.height} rx="16" fill={`url(#${id}g)`} />
            </g>
            <g className="sp-vacuum-pack-creases">
              {pack.boxes.map((box, index) => {
                const { hug, folds } = creases(box, index, pack.width);
                return (
                  <g key={index} className="sp-vacuum-pack-hug">
                    <path d={folds} fill="var(--sp-ink)" opacity=".3" />
                    <path className="sp-vacuum-pack-shade" d={hug} fill="none" stroke="var(--sp-ink)" strokeOpacity=".3" strokeWidth="3" strokeLinecap="round" transform="translate(0 1.6)" />
                    <path d={hug} fill="none" stroke="var(--sp-card)" strokeWidth="2" strokeLinecap="round" />
                  </g>
                );
              })}
            </g>
            <g className="sp-vacuum-pack-seal" fill="none" stroke="var(--sp-edge)">
              <rect x="5" y="5" width={pack.width - 10} height={pack.height - 10} rx="12" strokeWidth="9" strokeDasharray="1.5 2.5" strokeOpacity=".75" />
              <rect x=".75" y=".75" width={pack.width - 1.5} height={pack.height - 1.5} rx="15.5" strokeWidth="1.5" />
              <rect x="10.5" y="10.5" width={pack.width - 21} height={pack.height - 21} rx="7" strokeWidth="1" />
            </g>
          </svg>
        )}
        <span role="status" className="sp-sr">
          {pack ? done : ''}
        </span>
      </div>
    </>
  );
}
