import { useId, type ComponentProps, type ReactNode } from 'react';
import { createRandom } from '../kit/random.ts';
import { Style, classes } from '../kit/style.tsx';

const WIDE = 272;
const HIGH = 80;

interface Crystal {
  x: number;
  y: number;
  /** Which way it points: 0 is down, from the top edge. */
  turn: number;
  wide: number;
  long: number;
  /** The share of the file at which it grows. */
  at: number;
}

/** The same cluster on the server and in the browser. */
const CRYSTALS = ((): readonly Crystal[] => {
  const random = createRandom(11);
  const one = (x: number, y: number, inward: number, wide: number, long: number, at: number): Crystal => ({ x, y, turn: inward + (random() - 0.5) * 50, wide: wide + random() * 6, long: long + random() * 9, at });
  const rows = [0, 1, 2, 3, 4, 5, 6, 7].flatMap((i) => {
    const x = 10 + i * 36;
    return [
      // Long ones stand behind and come late, stubby ones in front and come first.
      one(x + 6, 0, 0, 15, 32, 0.42 + random() * 0.5),
      one(x - 6, HIGH, 180, 15, 32, 0.42 + random() * 0.5),
      one(x - 10, 0, 0, 14, 18, 0.03 + random() * 0.34),
      one(x + 12, HIGH, 180, 14, 18, 0.03 + random() * 0.34),
    ];
  });
  const ends = [22, 58].flatMap((y) => [one(0, y, -90, 16, 30, 0.1 + random() * 0.5), one(WIDE, y, 90, 16, 30, 0.1 + random() * 0.5)]);
  // The last one reaches in from the end and closes the heart.
  const last: Crystal = { x: WIDE, y: 74, turn: 111, wide: 34, long: 134, at: 1 };
  return [...[...rows, ...ends].sort((a, b) => b.long - a.long), last];
})();

/** How much of the accent each face holds. Pale enough for the label to stay readable on all of them. */
const face = (share: number): string => `color-mix(in oklab,var(--sp-tone) ${share}%,var(--sp-card))`;

const css = `
.sp-crystal-download{position:relative;display:grid;place-items:center;align-content:center;width:${WIDE}px;height:${HIGH}px;overflow:clip;border-radius:16px;background:var(--sp-card);box-shadow:inset 0 0 0 1.5px var(--sp-edge);border:1px solid transparent;font-size:17px;font-weight:700;transition:scale var(--sp-press)}
.sp-crystal-download:active{scale:.97}
.sp-crystal-download svg{position:absolute;inset:-1px;width:${WIDE}px;height:${HIGH}px;pointer-events:none}
.sp-crystal-download-grow{stroke:light-dark(color-mix(in oklab,var(--sp-tone) 62%,#fff),color-mix(in oklab,var(--sp-tone) 45%,#fff));stroke-width:1;stroke-linejoin:round;scale:1 0;opacity:0;transition:scale 120ms,opacity 120ms}
.sp-crystal-download-grow[data-on]{scale:1;opacity:1;transition:scale var(--sp-pop),opacity 60ms}
.sp-crystal-download-ground{fill:${face(12)};opacity:0;transition:opacity 300ms}
.sp-crystal-download[data-status=done] .sp-crystal-download-ground{opacity:1}
.sp-crystal-download-text{position:relative;display:grid;justify-items:center;line-height:1.3;text-shadow:0 0 4px var(--sp-card),0 0 8px var(--sp-card),0 0 2px var(--sp-card)}
.sp-crystal-download-text small{font-size:13px;font-weight:600;font-variant-numeric:tabular-nums}
.sp-crystal-download-glint{opacity:0}
.sp-crystal-download[data-status=done] .sp-crystal-download-glint{animation:sp-crystal-download-glint 800ms cubic-bezier(.45,0,.3,1) 380ms both}
.sp-crystal-download[data-status=done]{animation:sp-crystal-download-set var(--sp-loose) 300ms}
@keyframes sp-crystal-download-glint{0%{opacity:1;translate:-90px 0}100%{opacity:1;translate:${WIDE + 90}px 0}}
@keyframes sp-crystal-download-set{35%{scale:1.035}}
@media (prefers-reduced-motion:reduce){.sp-crystal-download,.sp-crystal-download-grow,.sp-crystal-download-grow[data-on]{transition:opacity 150ms}.sp-crystal-download-grow{scale:1}.sp-crystal-download[data-status=done],.sp-crystal-download[data-status=done] .sp-crystal-download-glint{animation:none}}
@media (forced-colors:active){.sp-crystal-download{border-color:ButtonText}.sp-crystal-download svg{display:none}}
`;

export interface CrystalDownloadProps extends Omit<ComponentProps<'button'>, 'children'> {
  /** What gets downloaded. */
  children: ReactNode;
  /** The line under it before the download, such as the size. */
  detail?: string;
  /** How much has arrived, from 0 to 1. */
  progress?: number;
  /** Where the download stands. */
  status?: 'idle' | 'loading' | 'done';
  /** The line under it once the file is there. */
  done?: string;
}

/**
 * A download button that crystallises. Pointed crystals grow in from its edges
 * as the file arrives, the last one closes the heart and a glint runs across.
 */
export function CrystalDownload({ children, detail = '', progress = 0, status = 'idle', done = 'Saved to downloads', className, type = 'button', ...props }: CrystalDownloadProps) {
  const share = status === 'done' ? 1 : status === 'idle' ? 0 : Math.min(0.99, Math.max(0.03, progress));
  const clip = useId();

  return (
    <>
      <Style name="crystal-download">{css}</Style>
      <button {...props} type={type} className={classes('sp sp-crystal-download', className)} data-status={status}>
        <svg viewBox={`0 0 ${WIDE} ${HIGH}`} aria-hidden="true">
          <rect className="sp-crystal-download-ground" width={WIDE} height={HIGH} />
          {CRYSTALS.map(({ x, y, turn, wide, long, at }, index) => {
            const half = wide / 2;
            // Where the straight sides end and the point begins.
            const neck = long - wide * 0.7;
            const deep = index % 3;
            return (
              <g key={index} transform={`translate(${x} ${y}) rotate(${turn.toFixed(1)})`}>
                <g className="sp-crystal-download-grow" data-on={share >= at || undefined}>
                  {/* Three faces: the lit side, the shaded side and the bevel of the point. */}
                  <path d={`M${-half} -8V${neck.toFixed(1)}L0 ${long.toFixed(1)}V-8Z`} fill={face(18 + deep * 7)} />
                  <path d={`M${half} -8V${neck.toFixed(1)}L0 ${long.toFixed(1)}V-8Z`} fill={face(36 + deep * 8)} />
                  <path d={`M${-half} ${neck.toFixed(1)}L0 ${(neck - wide * 0.25).toFixed(1)}V${long.toFixed(1)}Z`} fill={face(7)} />
                </g>
              </g>
            );
          })}
        </svg>
        <svg viewBox={`0 0 ${WIDE} ${HIGH}`} aria-hidden="true">
          <clipPath id={clip}>
            <rect width={WIDE} height={HIGH} rx="16" />
          </clipPath>
          <g clipPath={`url(#${clip})`}>
            <g className="sp-crystal-download-glint">
              <path d="M-6 0H60L30 80H-36Z" fill="var(--sp-tone)" opacity=".4" />
              <path d="M10 0H42L12 80H-20Z" style={{ fill: 'light-dark(#fff,rgb(255 255 255/.3))' }} />
              <path d="M54 0H62L32 80H24Z" style={{ fill: 'light-dark(#fff,rgb(255 255 255/.3))' }} />
            </g>
          </g>
        </svg>
        <span className="sp-crystal-download-text">
          {children}
          <small>{status === 'done' ? done : status === 'loading' ? `${Math.round(progress * 100)}%` : detail}</small>
        </span>
        <span role="status" className="sp-sr">
          {status === 'done' ? done : ''}
        </span>
      </button>
    </>
  );
}
