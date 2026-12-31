'use client';

import { useState, type ComponentProps, type ReactNode } from 'react';
import { Style, classes } from '../kit/style.tsx';
import { vars } from '../kit/split.tsx';

/** Left, top and width in percent of the desk, and how crooked the print lies. */
const PLACES = [
  { x: 4, y: 4, width: 43, turn: -6 },
  { x: 53, y: 8, width: 43, turn: 5 },
  { x: 25, y: 52, width: 46, turn: -2 },
] as const;

/** The desk is four wide and five high, and so is a print: its height in percent equals its width. */
function corner({ x, y, width, turn }: (typeof PLACES)[number]): [number, number] {
  const angle = (turn * Math.PI) / 180;
  const dx = width * 0.34;
  const dy = width * 0.36 * 1.25;
  return [
    Number((x + width / 2 + dx * Math.cos(angle) - dy * Math.sin(angle)).toFixed(2)),
    Number((y + width / 2 + (dx * Math.sin(angle) + dy * Math.cos(angle)) / 1.25).toFixed(2)),
  ];
}

const css = `
@property --sp-paperweight-breeze-gust{syntax:'<length>';inherits:true;initial-value:14px}
@property --sp-paperweight-breeze-free{syntax:'<number>';inherits:true;initial-value:1}
.sp-paperweight-breeze{position:relative;width:min(100%,340px);aspect-ratio:4/5;border-radius:14px;overflow:clip;isolation:isolate;background:repeating-linear-gradient(94deg,transparent 0 22px,rgb(80 45 15/.13) 22px 24px,transparent 24px 41px),light-dark(#c99f6d,#4a3421)}
.sp-paperweight-breeze-print{--c:calc(var(--sp-paperweight-breeze-gust)*var(--sp-paperweight-breeze-free));position:absolute;aspect-ratio:4/5;rotate:calc(var(--turn) - var(--sp-paperweight-breeze-free)*1.5deg);filter:drop-shadow(0 2px 2px rgb(0 0 0/.3));animation:sp-paperweight-breeze-gust var(--every) var(--after) ease-in-out infinite;transition:--sp-paperweight-breeze-free var(--sp-loose),scale var(--sp-press)}
.sp-paperweight-breeze-print:active{scale:.98}
.sp-paperweight-breeze-print[aria-pressed=true]{--sp-paperweight-breeze-free:0;transition:--sp-paperweight-breeze-free 300ms 240ms var(--sp-out),scale var(--sp-press)}
.sp-paperweight-breeze-sheet{position:absolute;inset:0;display:grid;grid-template-rows:1fr auto;padding:7px 7px 0;background:#fbf8f0;clip-path:polygon(0 0,100% 0,100% calc(100% - var(--c)),calc(100% - var(--c)) 100%,0 100%)}
.sp-paperweight-breeze-picture{display:block;min-height:0;overflow:hidden}
.sp-paperweight-breeze-picture>*{width:100%;height:100%}
.sp-paperweight-breeze-name{padding:5px 0 6px;color:#2b261e;font-size:12px;font-weight:600;text-align:start;white-space:nowrap}
.sp-paperweight-breeze-curl{position:absolute;right:0;bottom:0;width:var(--c);height:var(--c);filter:drop-shadow(-3px -3px 3px rgb(0 0 0/.3))} /* lint-ok: physical - the wind lifts the same corner in every language */
.sp-paperweight-breeze-curl::after{content:'';position:absolute;inset:0;background:linear-gradient(135deg,#fff 10%,#f3eee0 38%,#c9c1ad 50%);clip-path:polygon(0 0,100% 0,0 100%);border-radius:0 0 0 3px}
.sp-paperweight-breeze-weight{position:absolute;inset:0;pointer-events:none;transition:translate var(--sp-move)}
.sp-paperweight-breeze-brass{position:absolute;left:0;top:0;width:66px;height:66px;margin:-33px;border-radius:50%;background:radial-gradient(circle at 38% 32%,#fff6cc 0 5px,#e8c468 14px,transparent 15px),radial-gradient(circle,#a87b22 0 14px,#6e4b10 15px,#d9ae4b 17px,#c49532 25px,#f3d583 28px,#8a641a 32px,#5d420e);box-shadow:4px 7px 9px rgb(0 0 0/.45)}
.sp-paperweight-breeze-brass[data-hop]{animation:sp-paperweight-breeze-hop 520ms var(--sp-both)}
@keyframes sp-paperweight-breeze-gust{0%{--sp-paperweight-breeze-gust:12px}18%{--sp-paperweight-breeze-gust:48px}28%{--sp-paperweight-breeze-gust:32px}40%{--sp-paperweight-breeze-gust:54px}62%{--sp-paperweight-breeze-gust:18px}72%{--sp-paperweight-breeze-gust:32px}100%{--sp-paperweight-breeze-gust:12px}}
@keyframes sp-paperweight-breeze-hop{45%{scale:1.24;box-shadow:16px 26px 18px rgb(0 0 0/.3)}80%{scale:.96}}
@media (prefers-reduced-motion:reduce){.sp-paperweight-breeze-print{animation:none;--sp-paperweight-breeze-gust:26px;transition:none}.sp-paperweight-breeze-print[aria-pressed=true]{transition:none}.sp-paperweight-breeze-weight{transition:none}.sp-paperweight-breeze-brass[data-hop]{animation:none}}
@media (forced-colors:active){.sp-paperweight-breeze-sheet{border:1px solid CanvasText}.sp-paperweight-breeze-brass{border:4px solid ButtonText}}
`;

export interface PaperweightBreezeProps extends Omit<ComponentProps<'div'>, 'children' | 'onChange'> {
  /** Three prints. Each picture should fill a box about four wide and five high. */
  prints: readonly { name: string; picture: ReactNode }[];
  /** Which print lies under the weight at first. */
  defaultHeld?: number;
  /** Name of a print button. `{name}` is the name of the print. */
  label?: string;
  /** Called with the print that was weighed down. */
  onValueChange?: (index: number) => void;
}

/** Prints on a desk by an open window. The breeze lifts their loose corners, and only the one under the brass weight lies still. */
export function PaperweightBreeze({ prints, defaultHeld = 0, label = 'Put the weight on {name}', onValueChange, className, ...props }: PaperweightBreezeProps) {
  const [held, setHeld] = useState(defaultHeld);
  const [moves, setMoves] = useState(0);
  const [across, down] = corner(PLACES[held] ?? PLACES[0]);
  // Not off the edge of the desk, also at the top of its hop.
  const x = Math.min(across, 86);
  const y = Math.min(down, 87);

  return (
    <>
      <Style name="paperweight-breeze">{css}</Style>
      <div {...props} className={classes('sp sp-paperweight-breeze', className)} dir="ltr">
        {prints.slice(0, PLACES.length).map((print, index) => {
          const place = PLACES[index]!;
          return (
            <button
              key={print.name}
              type="button"
              className="sp-paperweight-breeze-print"
              style={{
                ...vars({ '--turn': `${place.turn}deg`, '--every': `${3.4 + index * 0.7}s`, '--after': `${-index * 1.3}s` }),
                left: `${place.x}%`,
                top: `${place.y}%`,
                width: `${place.width}%`,
                zIndex: held === index ? 1 : 0,
              }}
              aria-label={label.replace('{name}', print.name)}
              aria-pressed={held === index}
              onClick={() => {
                if (held === index) return;
                setHeld(index);
                setMoves((count) => count + 1);
                onValueChange?.(index);
              }}
            >
              <span className="sp-paperweight-breeze-sheet">
                <span className="sp-paperweight-breeze-picture" inert>
                  {print.picture}
                </span>
                <span className="sp-paperweight-breeze-name">{print.name}</span>
              </span>
              <span className="sp-paperweight-breeze-curl" />
            </button>
          );
        })}
        <span className="sp-paperweight-breeze-weight" style={{ translate: `${x}% ${y}%`, zIndex: 2 }} aria-hidden="true">
          {/* A new element for each move, so the lift and the thud play again. */}
          <span key={moves} className="sp-paperweight-breeze-brass" data-hop={moves > 0 || undefined} />
        </span>
      </div>
    </>
  );
}
