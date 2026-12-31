'use client';

import { useId, useState, type ComponentProps, type ReactNode } from 'react';
import { vars } from '../kit/split.tsx';
import { Style, classes } from '../kit/style.tsx';

/**
 * The window of a moon phase watch: a half circle with two humps along the
 * bottom. A moon that travels behind a hump is eaten from one side.
 */
const WINDOW = 'M-92 0A92 92 0 0 1 92 0H86A36 36 0 0 0 14 0H-14A36 36 0 0 0 -86 0Z';

/** One beat of the movement for each twelfth: it jumps, overshoots a hair and rests. */
const TICKS = `linear(0,${Array.from({ length: 12 }, (_, beat) => {
  const at = (share: number): string => `${(((beat + share) / 12) * 100).toFixed(2)}%`;
  const to = (beat + 1) / 12;
  return `${(to - 1 / 12).toFixed(4)} ${at(0.3)},${(to + 0.012).toFixed(4)} ${at(0.62)},${to.toFixed(4)} ${at(0.78)}`;
}).join(',')},1)`;

const STARS = [
  [-62, -38], [-40, -70], [-12, -22], [18, -78], [44, -44], [70, -30], [-76, -12], [34, -16], [62, -60], [-22, -84], [4, 40], [58, 36], [-52, 44],
] as const;

const css = `
.sp-moon-phase{display:grid;justify-items:center;gap:14px;width:min(100%,280px);padding:22px 20px 20px;border-radius:18px;background:var(--sp-card);text-align:center}
.sp-moon-phase svg{width:208px;height:auto;overflow:visible}
.sp-moon-phase-sky{fill:light-dark(oklch(.28 .085 265),oklch(.24 .07 268))}
.sp-moon-phase-moon{fill:light-dark(oklch(.89 .085 92),oklch(.9 .07 95))}
.sp-moon-phase-crater{fill:light-dark(oklch(.8 .085 85),oklch(.8 .07 90))}
.sp-moon-phase-disc{rotate:var(--turn);transition:rotate 1500ms ${TICKS};animation:sp-moon-phase-run 2000ms ${TICKS} 200ms backwards}
@keyframes sp-moon-phase-run{from{rotate:0deg}}
.sp-moon-phase-bezel{fill:none;stroke:var(--sp-edge);stroke-width:2.500}
.sp-moon-phase-marks{stroke:var(--sp-quiet);stroke-width:1.500;stroke-linecap:round}
.sp-moon-phase-text{display:grid;gap:2px;font-size:13px;color:var(--sp-quiet);min-height:42px}
.sp-moon-phase-text strong{font-size:18px;color:var(--sp-ink)}
.sp-moon-phase button{min-height:42px;padding:0 20px;border-radius:10px;background:var(--sp-ink);color:var(--sp-paper);font-size:14px;font-weight:600;transition:scale var(--sp-press)}
.sp-moon-phase button:active{scale:.96}
@media (prefers-reduced-motion:reduce){.sp-moon-phase-disc{animation:none;transition:none}.sp-moon-phase button{transition:none}}
@media (forced-colors:active){.sp-moon-phase-moon{fill:CanvasText}.sp-moon-phase-sky{fill:Canvas;stroke:CanvasText}}
`;

export interface MoonPhaseProps extends Omit<ComponentProps<'div'>, 'children' | 'title'> {
  /** How much of the membership is left, from 0 to 1. It decides how much moon shows. */
  left?: number;
  /** The headline and a line under it, before renewing. */
  children: ReactNode;
  /** What stands there once it is renewed. */
  renewed: ReactNode;
  /** Text of the button. */
  action?: string;
  /** Text of the button that takes it back. */
  undo?: string;
  /** Called when renewing or taking it back. */
  onRenewedChange?: (renewed: boolean) => void;
}

/** A renewal card with a moon window like a watch. The moon wanes as the membership runs out and fills again on renewal. */
export function MoonPhase({ left = 0.25, children, renewed, action = 'Renew for a year', undo = 'Undo', onRenewedChange, className, ...props }: MoonPhaseProps) {
  const [done, setDone] = useState(false);
  const id = useId();
  // Straight up is a full moon, a quarter turn hides it behind a hump. Renewing runs on to the next moon.
  const turn = done ? 180 : (1 - Math.min(1, Math.max(0, left))) * 90;

  const moon = (angle: number): ReactNode => (
    <g transform={`rotate(${angle})`}>
      <circle className="sp-moon-phase-moon" cy="-50" r="34" />
      <circle className="sp-moon-phase-crater" cx="-12" cy="-60" r="7" />
      <circle className="sp-moon-phase-crater" cx="11" cy="-43" r="9" />
      <circle className="sp-moon-phase-crater" cx="10" cy="-67" r="3.500" />
      <circle className="sp-moon-phase-crater" cx="-14" cy="-36" r="4" />
    </g>
  );

  return (
    <>
      <Style name="moon-phase">{css}</Style>
      <div {...props} className={classes('sp sp-moon-phase', className)}>
        <svg viewBox="-106 -108 212 116" aria-hidden="true">
          <clipPath id={id}>
            <path d={WINDOW} />
          </clipPath>
          <g clipPath={`url(#${id})`}>
            <path className="sp-moon-phase-sky" d={WINDOW} />
            <g className="sp-moon-phase-disc" style={vars({ '--turn': `${turn}deg` })}>
              {/* The disc is a whole circle. This ring fixes the point it turns around. */}
              <circle r="96" fill="none" />
              {STARS.map(([x, y], index) => (
                <circle key={index} cx={x} cy={y} r={index % 3 ? 1.2 : 2} fill="#fff" opacity=".8" />
              ))}
              {moon(0)}
              {moon(180)}
            </g>
          </g>
          <path className="sp-moon-phase-bezel" d={WINDOW} />
          <g className="sp-moon-phase-marks">
            {Array.from({ length: 13 }, (_, index) => (
              <path key={index} d={index % 3 ? 'M0 -97v-4' : 'M0 -97v-8'} transform={`rotate(${index * 15 - 90})`} />
            ))}
          </g>
        </svg>
        <div className="sp-moon-phase-text" role="status">
          {done ? renewed : children}
        </div>
        <button
          type="button"
          onClick={() => {
            setDone(!done);
            onRenewedChange?.(!done);
          }}
        >
          {done ? undo : action}
        </button>
      </div>
    </>
  );
}
