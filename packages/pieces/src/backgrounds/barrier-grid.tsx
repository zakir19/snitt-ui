import { useId, type ComponentProps } from 'react';
import { vars } from '../kit/split.tsx';
import { Style, classes } from '../kit/style.tsx';

const css = `
.sp-barrier-grid{width:min(100%,320px);overflow:clip;border-radius:12px}
.sp-barrier-grid svg{width:100%;height:auto}
.sp-barrier-grid-slats{animation:sp-barrier-grid-slide calc(var(--sp-barrier-grid-t)*8) steps(24,end) infinite alternate}
@keyframes sp-barrier-grid-slide{to{transform:translateX(72px)}}
@media (prefers-reduced-motion:reduce){.sp-barrier-grid-slats,.sp-barrier-grid-frame:not([data-first]){display:none}.sp-barrier-grid-frame{mask:none!important}}
`;

const STEP = 3;
const FRAMES = 3;
const PERIOD = STEP * FRAMES;
const W = 320;
const H = 300;
/** The sheet is narrower than the print, so some of the jumble always lies bare beside it. */
const SHEET = 29 * PERIOD;

/** One gull: the body stays, the wings are where they are at this moment of the beat. */
function gull(x: number, y: number, size: number, frame: number) {
  // Up, level, down: the tips trail the elbows, as on a real bird.
  const [elbow, tip] = (
    [
      [-34, -52],
      [-20, -6],
      [6, 40],
    ] as const
  )[frame % FRAMES] ?? [0, 0];
  // Broad wings: two thirds of the picture is always covered, so thin ones would vanish.
  const wing = (side: number) =>
    `M${side * 8} -18Q${side * 40} ${elbow - 26} ${side * 68} ${elbow - 6}Q${side * 100} ${elbow} ${side * 132} ${tip}Q${side * 92} ${elbow + 34} ${side * 62} ${elbow + 40}Q${side * 34} ${elbow / 2 + 34} ${side * 8} 24Z`;
  return (
    <g transform={`translate(${x} ${y}) scale(${size})`}>
      <path d={wing(-1)} />
      <path d={wing(1)} />
      <path d="M0 -46C12 -46 15 -34 13 -22C22 -2 17 24 9 36L22 62L0 52L-22 62L-9 36C-17 24 -22 -2 -13 -22C-15 -34 -12 -46 0 -46Z" />
    </g>
  );
}

/** The picture at one of its four moments: three gulls out of step, a sun with turning rays and a running sea. */
function drawing(frame: number) {
  const turn = (frame * Math.PI) / 4 / FRAMES;
  const roll = (frame / FRAMES) * 48 - 48;
  return (
    <>
      {gull(154, 130, 1.08, frame)}
      {gull(70, 46, 0.4, frame + 1)}
      <g fill="#e8531f" color="#e8531f">
      <circle cx="270" cy="50" r="17" />
      {Array.from({ length: 8 }, (_, index) => {
        const at = turn + (index * Math.PI) / 4;
        const point = (r: number) => `${(270 + r * Math.cos(at)).toFixed(1)} ${(50 + r * Math.sin(at)).toFixed(1)}`;
        // A tapering ray: wide at the foot, so it survives the slats.
        const side = (by: number) => `${(270 + 23 * Math.cos(at + by)).toFixed(1)} ${(50 + 23 * Math.sin(at + by)).toFixed(1)}`;
        return <path key={index} d={`M${side(-0.24)}L${point(42)}L${side(0.24)}Z`} />;
      })}
      </g>
      {[0, 1].map((row) => (
        <path
          key={row}
          d={`M${row ? -48 - roll - 48 : roll} ${258 + row * 26}${'q12 -14 24 0t24 0'.repeat(10)}`}
          fill="none"
          stroke="#1d4fc4"
          strokeWidth="11"
        />
      ))}
    </>
  );
}

export interface BarrierGridProps extends ComponentProps<'div'> {
  /** Says what the moving picture shows. */
  label?: string;
  /** Seconds for one wing beat. The sheet moves one slat gap in that time. */
  beat?: number;
  /** Set to false to lift the sheet off and see the drawing as it is printed. */
  slats?: boolean;
}

/** A sheet of dark slats is pushed to and fro over a still, interlaced drawing, and under it the gulls fly. */
export function BarrierGrid({ label = 'Gulls flying over waves', beat = 0.6, slats = true, className, style, ...props }: BarrierGridProps) {
  const id = useId();
  return (
    <>
      <Style name="barrier-grid">{css}</Style>
      <div {...props} className={classes('sp sp-barrier-grid', className)} style={{ ...vars({ '--sp-barrier-grid-t': `${beat}s` }), ...style }}>
        <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={label}>
          <defs>
            {Array.from({ length: FRAMES }, (_, frame) => (
              <pattern key={frame} id={`${id}p${frame}`} width={PERIOD} height={H} patternUnits="userSpaceOnUse">
                <rect x={frame * STEP} width={STEP} height={H} fill="#fff" />
              </pattern>
            ))}
            {Array.from({ length: FRAMES }, (_, frame) => (
              <mask key={frame} id={`${id}${frame}`} maskUnits="userSpaceOnUse" x="0" y="0" width={W} height={H}>
                <rect width={W} height={H} fill={`url(#${id}p${frame})`} />
              </mask>
            ))}
            <pattern id={`${id}s`} width={PERIOD} height={H} patternUnits="userSpaceOnUse">
              <rect x={STEP} width={PERIOD - STEP} height={H} fill="#4a5368" />
            </pattern>
          </defs>
          {/* Printed paper, the same by day and by night: what shows through a slit has to be bright. */}
          <rect width={W} height={H} fill="#fff6dc" />
          {Array.from({ length: FRAMES }, (_, frame) => (
            <g key={frame} className="sp-barrier-grid-frame" data-first={frame === 0 || undefined} mask={`url(#${id}${frame})`} fill="#0b0d14" color="#0b0d14">
              {drawing(frame)}
            </g>
          ))}
          {slats && (
            <g className="sp-barrier-grid-slats">
              <rect width={SHEET} height={H} fill={`url(#${id}s)`} />
              {/* The card edges of the sheet, so it reads as a thing that lies on the print. */}
              <path d={`M-2 0V${H}M${SHEET} 0V${H}`} stroke="#1c2233" strokeWidth="5" />
              <path d={`M${SHEET + 5} 0V${H}`} stroke="#000" strokeOpacity=".18" strokeWidth="6" />
              <path d={`M${SHEET - 2} ${H / 2 - 26}h8a8 8 0 0 1 8 8v36a8 8 0 0 1-8 8h-8Z`} fill="#e8531f" />
            </g>
          )}
        </svg>
      </div>
    </>
  );
}
