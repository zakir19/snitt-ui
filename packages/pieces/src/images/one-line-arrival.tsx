import { useId, type ComponentProps, type ReactNode } from 'react';
import { Style, classes } from '../kit/style.tsx';

const css = `
.sp-one-line-arrival{position:relative;width:min(100%,320px);aspect-ratio:1;margin:0;overflow:clip;border-radius:14px;background:#fbf8f1;box-shadow:0 1px 3px rgb(0 0 0/.25)}
.sp-one-line-arrival>svg{width:100%;height:100%}
.sp-one-line-arrival-soak{fill:none;stroke:#fff;stroke-width:420;stroke-linejoin:round;stroke-linecap:round;animation:sp-one-line-arrival-soak 1700ms 2300ms cubic-bezier(.45,0,.7,1) both}
.sp-one-line-arrival-line{fill:none;stroke:#3a3835;stroke-width:2.4;stroke-linejoin:round;stroke-linecap:round;stroke-dasharray:1 2;opacity:0;animation:sp-one-line-arrival-draw 2400ms cubic-bezier(.4,.1,.5,.9) both,sp-one-line-arrival-gone 600ms 3600ms both}
.sp-one-line-arrival-pencil{opacity:0;offset-rotate:0deg;animation:sp-one-line-arrival-go 2400ms cubic-bezier(.4,.1,.5,.9) both}
@keyframes sp-one-line-arrival-draw{0%{stroke-dashoffset:1;opacity:1}100%{stroke-dashoffset:0;opacity:1}}
@keyframes sp-one-line-arrival-gone{from{opacity:1}to{opacity:0}}
@keyframes sp-one-line-arrival-go{0%{offset-distance:0%;opacity:1}92%{offset-distance:92%;opacity:1}100%{offset-distance:100%;opacity:0}}
@keyframes sp-one-line-arrival-soak{from{stroke-width:0}}
@media (prefers-reduced-motion:reduce){.sp-one-line-arrival-line,.sp-one-line-arrival-pencil{animation:none}.sp-one-line-arrival-soak{animation:none}}
@media (forced-colors:active){.sp-one-line-arrival{forced-color-adjust:none}}
`;

export interface OneLineArrivalProps extends ComponentProps<'figure'> {
  /** The finished picture, as SVG elements or an `<image>` on a box 320 wide and high. */
  children: ReactNode;
  /** One unbroken SVG path round the subject, on the same box. */
  path: string;
  /** What the picture shows, for screen readers. */
  label: string;
}

/** A picture that arrives by hand: one pencil line draws its subject, then colour soaks out from the line. */
export function OneLineArrival({ children, path, label, className, ...props }: OneLineArrivalProps) {
  const id = useId().replaceAll(':', '');
  return (
    <>
      <Style name="one-line-arrival">{css}</Style>
      <figure role="img" aria-label={label} {...props} className={classes('sp sp-one-line-arrival', className)} dir="ltr">
        <svg viewBox="0 0 320 320" aria-hidden="true">
          {/* The ragged edge that wet paint leaves. */}
          <filter id={`${id}-wet`} filterUnits="userSpaceOnUse" x="-40" y="-40" width="400" height="400">
            <feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves="2" seed="7" />
            <feDisplacementMap in="SourceGraphic" scale="34" xChannelSelector="R" yChannelSelector="G" />
            <feGaussianBlur stdDeviation="3" />
          </filter>
          <mask id={`${id}-colour`} maskUnits="userSpaceOnUse" x="0" y="0" width="320" height="320">
            <g filter={`url(#${id}-wet)`}>
              <path className="sp-one-line-arrival-soak" d={path} />
            </g>
          </mask>
          <g mask={`url(#${id}-colour)`}>{children}</g>
          <path className="sp-one-line-arrival-line" d={path} pathLength={1} />
          <g className="sp-one-line-arrival-pencil" style={{ offsetPath: `path('${path}')` }}>
            <path d="M0 0 16-8 10-16z" fill="#e8c79a" />
            <path d="M0 0 5.3-2.700 3.3-5.300z" fill="#2c2a27" />
            <path d="M10-16 52-72 60-64 16-8z" fill="#e8a02c" stroke="#8a5a10" strokeWidth="1" />
            <path d="M52-72 58-80q4-3 8 1t1 8l-7 7z" fill="#e0707a" />
          </g>
        </svg>
      </figure>
    </>
  );
}
