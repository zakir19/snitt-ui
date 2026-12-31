'use client';

import { useId, useRef, useState, type ComponentProps, type ReactNode } from 'react';
import { useFrame } from '../kit/live.ts';
import { vars } from '../kit/split.tsx';
import { Style, classes } from '../kit/style.tsx';

const css = `
.sp-thaw-unlock{position:relative;display:grid;justify-items:center;width:min(100%,292px)}
.sp-thaw-unlock-block{position:relative;width:100%;height:196px}
.sp-thaw-unlock-card{position:absolute;inset:8px;padding:14px 16px;border-radius:12px;background:var(--sp-card);overflow:clip;font-size:14px}
.sp-thaw-unlock-ice{position:absolute;inset:0;background:radial-gradient(circle at 16% 70%,#fff9 0 3px,#fff3 4px,transparent 5px),radial-gradient(circle at 21% 81%,#fff9 0 1.5px,transparent 2.5px),radial-gradient(circle at 84% 38%,#fff9 0 2px,transparent 3px),radial-gradient(circle at 77% 85%,#fff7 0 4px,#fff2 6px,transparent 7px),linear-gradient(115deg,transparent 16%,#fff6 17% 25%,transparent 26% 29%,#fff5 30% 33%,transparent 34% 68%,#fff4 69% 80%,transparent 81%),linear-gradient(light-dark(oklch(.93 .045 225/.55),oklch(.62 .07 230/.45)),light-dark(oklch(.8 .09 235/.7),oklch(.45 .085 240/.65)));box-shadow:inset 0 0 0 5px #fff5,inset 0 -16px 18px light-dark(oklch(.62 .11 240/.5),oklch(.35 .09 245/.6)),inset 0 0 26px #fff8;backdrop-filter:blur(3.5px)}
.sp-thaw-unlock-shine{position:absolute;inset:0;width:100%;height:100%;overflow:visible;fill:none;pointer-events:none;stroke-linecap:round;stroke-linejoin:round}
.sp-thaw-unlock-shine path{vector-effect:non-scaling-stroke}
.sp-thaw-unlock-edge{stroke:light-dark(oklch(.6 .11 235),oklch(.86 .07 225));stroke-width:2}
.sp-thaw-unlock-lip{stroke:#fff;stroke-width:5;opacity:.85;translate:0 4px}
.sp-thaw-unlock-tag{position:absolute;top:50%;inset-inline:0;translate:0 -50%;display:flex;justify-content:center;pointer-events:none;opacity:clamp(0,1 - var(--m,0)*3,1)}
.sp-thaw-unlock-tag span{display:inline-flex;align-items:center;gap:7px;padding:7px 14px;border-radius:99px;background:var(--sp-card);font-size:13px;font-weight:600;box-shadow:0 2px 10px rgb(0 0 0/.16)}
.sp-thaw-unlock-bead{position:absolute;width:7px;height:9px;border-radius:50% 50% 50% 50%/60% 60% 40% 40%;background:light-dark(oklch(.84 .08 230),oklch(.62 .09 235));box-shadow:inset 2px 2px 0 rgb(255 255 255/.8);opacity:0;transition:opacity 900ms 500ms,translate 1600ms var(--sp-both)}
.sp-thaw-unlock[data-state=melting] .sp-thaw-unlock-bead{opacity:1;transition:opacity 200ms calc(var(--i)*260ms),translate 2600ms var(--sp-both) calc(var(--i)*260ms);translate:0 24px}
.sp-thaw-unlock-drop{position:absolute;top:188px;width:9px;height:12px;border-radius:50% 50% 50% 50%/65% 65% 35% 35%;background:light-dark(oklch(.72 .11 232),oklch(.74 .09 232));opacity:0}
.sp-thaw-unlock[data-state=melting] .sp-thaw-unlock-drop{animation:sp-thaw-unlock-fall 760ms calc(var(--i)*230ms) infinite}
@keyframes sp-thaw-unlock-fall{0%{opacity:1;scale:.3;translate:0 -4px}40%{opacity:1;scale:1;translate:0 2px;animation-timing-function:cubic-bezier(.5,0,1,1)}85%{opacity:1;scale:.8 1.3;translate:0 27px}86%,100%{opacity:0;translate:0 27px}}
.sp-thaw-unlock-floor{position:relative;width:100%;height:30px}
.sp-thaw-unlock-pool{position:absolute;top:18px;inset-inline:16px;height:10px;border-radius:50%;background:light-dark(oklch(.84 .08 230),oklch(.5 .08 235));scale:0 1;transition:scale 1500ms var(--sp-both),opacity 1500ms}
.sp-thaw-unlock-button{min-height:44px;margin-top:8px;padding:0 20px;border-radius:10px;background:var(--sp-ink);color:var(--sp-paper);font-weight:600;font-size:14px;transition:scale var(--sp-press)}
.sp-thaw-unlock-button:active{scale:.96}
@media (prefers-reduced-motion:reduce){.sp-thaw-unlock-bead,.sp-thaw-unlock-drop{display:none}.sp-thaw-unlock-pool,.sp-thaw-unlock-button{transition:none}}
@media (forced-colors:active){.sp-thaw-unlock-ice{background:none}}
`;

const STEPS = 44;

/**
 * The outline of the slab in percent when `m` of it has melted. The top comes
 * down, its corners turn round and lumps grow on it.
 */
function slab(m: number): { polygon: string; edge: string; body: string } {
  const round = 5 + 30 * Math.min(1, m * 1.6);
  const inset = 3 * m;
  const top: string[] = [];
  const points: string[] = [];
  for (let step = 0; step <= STEPS; step += 1) {
    const u = step / STEPS;
    const x = inset + u * (100 - 2 * inset);
    const corner = Math.min(1, (Math.min(u, 1 - u) * 100) / round);
    const lumps = Math.min(1, m * 4) * (Math.sin(u * 13 + m * 5) * 3 + Math.sin(u * 29 - m * 9) * 1.4);
    const y = Math.min(100, Math.max(0, m * 108 + lumps + round * 0.8 * (1 - Math.sqrt(1 - (1 - corner) ** 2))));
    top.push(`${x.toFixed(2)} ${y.toFixed(2)}`);
    points.push(`${x.toFixed(2)}% ${y.toFixed(2)}%`);
  }
  const edge = `M${top.join('L')}`;
  return { polygon: `polygon(${points.join(',')},${100 - inset / 2}% 100%,${inset / 2}% 100%)`, edge, body: `${edge}L${100 - inset / 2} 100L${inset / 2} 100Z` };
}

const SOLID = slab(0);

export interface ThawUnlockProps extends Omit<ComponentProps<'div'>, 'children'> {
  /** What the ice locks away. */
  children: ReactNode;
  /** Words on the ice. */
  lockedLabel?: string;
  /** Text of the button that melts it. */
  action?: string;
  /** Text of the button that freezes it again. */
  again?: string;
  /** Called when the card is locked or unlocked. */
  onLockedChange?: (locked: boolean) => void;
}

/** A locked card inside a slab of ice. Unlocking melts it from the top down until the card is dry. */
export function ThawUnlock({ children, lockedLabel = 'Comes with Crew', action = 'Unlock with Crew', again = 'Freeze it again', onLockedChange, className, ...props }: ThawUnlockProps) {
  const [locked, setLocked] = useState(true);
  const root = useRef<HTMLDivElement>(null);
  const ice = useRef<HTMLDivElement>(null);
  const edge = useRef<SVGPathElement>(null);
  const lip = useRef<SVGPathElement>(null);
  const pool = useRef<HTMLSpanElement>(null);
  const melted = useRef(0);
  const id = useId();

  const wake = useFrame(root, ({ delta, still }) => {
    const target = locked ? 0 : 1;
    const before = melted.current;
    const next = still ? target : locked ? Math.max(0, before - delta / 0.7) : Math.min(1, before + delta / 2.6);
    melted.current = next;
    const shape = slab(next);
    if (ice.current) {
      ice.current.style.clipPath = shape.polygon;
      ice.current.style.visibility = next === 1 ? 'hidden' : '';
      // The last sliver soaks away into the pool.
      ice.current.style.opacity = String(Math.min(1, (1 - next) * 4));
    }
    edge.current?.setAttribute('d', shape.body);
    lip.current?.setAttribute('d', shape.edge);
    const box = root.current;
    if (box) {
      box.style.setProperty('--m', String(next));
      box.dataset.state = next === target ? (locked ? 'frozen' : 'dry') : locked ? 'freezing' : 'melting';
      // The edge lines are gone once the ice is.
      box.querySelector('svg')?.style.setProperty('opacity', String(Math.max(0, Math.min(1, (0.86 - next) * 6))));
    }
    if (pool.current) pool.current.style.scale = `${next === 1 || locked ? 0 : Math.min(1, next * 1.5)} 1`;
    return next !== target;
  });

  return (
    <>
      <Style name="thaw-unlock">{css}</Style>
      <div {...props} ref={root} className={classes('sp sp-thaw-unlock', className)} data-state="frozen">
        <div className="sp-thaw-unlock-block">
          <div className="sp-thaw-unlock-card" id={id} inert={locked}>
            {children}
            {[56, 64, 72].map((at, index) => (
              <span key={at} className="sp-thaw-unlock-bead" aria-hidden="true" style={{ ...vars({ '--i': index }), insetInlineStart: `${at}%`, top: 30 + ((index * 37) % 80) }} />
            ))}
          </div>
          <div ref={ice} className="sp-thaw-unlock-ice" aria-hidden="true" style={{ clipPath: SOLID.polygon }} />
          <svg className="sp-thaw-unlock-shine" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
            <path ref={lip} className="sp-thaw-unlock-lip" d={SOLID.edge} />
            <path ref={edge} className="sp-thaw-unlock-edge" d={SOLID.body} />
          </svg>
          <p className="sp-thaw-unlock-tag">
            <span>
              <svg width="13" height="14" viewBox="0 0 13 14" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                <rect x="1.5" y="6" width="10" height="7" rx="1.500" />
                <path d="M3.500 6V4a3 3 0 0 1 6 0v2" />
              </svg>
              {lockedLabel}
            </span>
          </p>
          {[24, 49, 73].map((at, index) => (
            <span key={at} className="sp-thaw-unlock-drop" aria-hidden="true" style={{ ...vars({ '--i': index }), insetInlineStart: `${at}%` }} />
          ))}
        </div>
        <div className="sp-thaw-unlock-floor" aria-hidden="true">
          <span ref={pool} className="sp-thaw-unlock-pool" />
        </div>
        <button
          type="button"
          className="sp-thaw-unlock-button"
          aria-controls={id}
          onClick={() => {
            setLocked(!locked);
            onLockedChange?.(!locked);
            // The loop reads `locked` on its next frame.
            soon(wake);
          }}
        >
          {locked ? action : again}
        </button>
      </div>
    </>
  );
}

/** Wakes the loop once React has the new state. */
const soon = (run: () => void): void => void setTimeout(run, 0);
