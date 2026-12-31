import { useId, type ComponentProps, type ReactNode } from 'react';
import { Style, classes } from '../kit/style.tsx';

/** The way the swab is led: rows across the canvas, while the hand rolls small circles. */
const ROWS: readonly (readonly [number, number])[] = [[30, 46], [292, 46], [292, 132], [28, 132], [28, 218], [292, 218], [292, 304], [28, 304], [28, 380], [300, 380]];
const ROLL = 26;
const PITCH = 84;

function loops(): string {
  const points: string[] = [];
  let walked = 0;
  for (let part = 1; part < ROWS.length; part += 1) {
    const [x1, y1] = ROWS[part - 1]!;
    const [x2, y2] = ROWS[part]!;
    const length = Math.hypot(x2 - x1, y2 - y1);
    const steps = Math.ceil(length / 5);
    for (let step = 0; step < steps; step += 1) {
      const share = step / steps;
      const angle = ((walked + share * length) / PITCH) * Math.PI * 2;
      points.push(`${(x1 + (x2 - x1) * share + Math.cos(angle) * ROLL).toFixed(1)} ${(y1 + (y2 - y1) * share + Math.sin(angle) * ROLL).toFixed(1)}`);
    }
    walked += length;
  }
  // Into two corners the rolling would otherwise leave brown.
  return `M${['16 20', ...points, '308 388'].join('L')}`;
}

const PATH = loops();

const css = `
.sp-swab-clean{width:min(100%,300px)}
.sp-swab-clean-stage{position:relative;width:100%;aspect-ratio:4/5;margin:0;border-radius:4px;overflow:hidden;box-shadow:0 0 0 7px #7a5a2c,0 0 0 9px #c9a45c,0 10px 24px rgb(0 0 0/.3);background:#6b521f}
.sp-swab-clean-stage>svg{width:100%;height:100%}
.sp-swab-clean-picture{width:100%;height:100%}
.sp-swab-clean-picture>*{display:block;width:100%;height:100%}
.sp-swab-clean-old{filter:sepia(.9) saturate(1.25) brightness(.62) contrast(.82)}
.sp-swab-clean-wipe{fill:none;stroke:#fff;stroke-linecap:round;stroke-linejoin:round;stroke-dasharray:1 2;stroke-dashoffset:0}
.sp-swab-clean-swab{display:none;offset-path:path('${PATH}');offset-rotate:0deg;offset-distance:100%}
.sp-swab-clean-dirt{opacity:0}
.sp-swab-clean-room{width:100%}
@supports (animation-timeline:view()){
@media (prefers-reduced-motion:no-preference){
.sp-swab-clean{view-timeline:--sp-swab-clean block}
.sp-swab-clean-room{height:640px}
.sp-swab-clean-stage{position:sticky;top:14px}
.sp-swab-clean-wipe,.sp-swab-clean-swab,.sp-swab-clean-dirt{animation:linear both;animation-timeline:--sp-swab-clean;animation-range:contain 0% contain 92%}
.sp-swab-clean-wipe{animation-name:sp-swab-clean-wipe}
.sp-swab-clean-swab{display:inline;animation-name:sp-swab-clean-go}
.sp-swab-clean-dirt{animation-name:sp-swab-clean-dirt}
}}
@keyframes sp-swab-clean-wipe{from{stroke-dashoffset:1}to{stroke-dashoffset:0}}
@keyframes sp-swab-clean-go{from{offset-distance:0%;opacity:1}96%{opacity:1}to{offset-distance:100%;opacity:0}}
@keyframes sp-swab-clean-dirt{from{opacity:0}30%{opacity:.6}to{opacity:.95}}
@media (forced-colors:active){.sp-swab-clean-stage{forced-color-adjust:none}}
`;

export interface SwabCleanProps extends Omit<ComponentProps<'div'>, 'children'> {
  /** The picture in its true colours. It should fill a box four wide and five high. */
  children: ReactNode;
}

/** A picture under yellowed varnish. As you scroll, a cotton swab rolls across it and leaves the true colours. */
export function SwabClean({ children, className, ...props }: SwabCleanProps) {
  const mask = `${useId().replaceAll(':', '')}-clean`;
  return (
    <>
      <Style name="swab-clean">{css}</Style>
      <div {...props} className={classes('sp sp-swab-clean', className)}>
        <figure className="sp-swab-clean-stage" dir="ltr">
          <svg viewBox="0 0 320 400">
            <mask id={mask} maskUnits="userSpaceOnUse" x="0" y="0" width="320" height="400">
              {/* A faint wide pass under the full one gives the cleaned patch a damp edge. */}
              <path className="sp-swab-clean-wipe" d={PATH} pathLength={1} strokeWidth={108} strokeOpacity={0.45} />
              <path className="sp-swab-clean-wipe" d={PATH} pathLength={1} strokeWidth={90} />
            </mask>
            <foreignObject width="320" height="400" aria-hidden="true">
              <div className="sp-swab-clean-picture sp-swab-clean-old" inert>
                {children}
              </div>
            </foreignObject>
            <foreignObject width="320" height="400" mask={`url(#${mask})`}>
              <div className="sp-swab-clean-picture">{children}</div>
            </foreignObject>
            <g className="sp-swab-clean-swab" aria-hidden="true">
              <ellipse cx="10" cy="14" rx="24" ry="14" fill="#000" opacity=".25" />
              <path d="M8-8 150-150" stroke="#8d6531" strokeWidth="12" strokeLinecap="round" />
              <path d="M8-10 150-152" stroke="#d9ab69" strokeWidth="7" strokeLinecap="round" />
              <g transform="rotate(-45)">
                <ellipse rx="28" ry="19" fill="#fbf8ef" stroke="#6e6553" strokeWidth="1.5" />
                <g className="sp-swab-clean-dirt">
                  <ellipse cx="-5" cy="2" rx="21" ry="15" fill="#9a671f" />
                  <ellipse cx="-11" cy="4" rx="11" ry="9" fill="#6d430f" />
                </g>
                <path d="M-18-8q14-8 32-3M-16 9q15 7 30 1M8-12q10 10 6 23" fill="none" stroke="#8a806a" strokeWidth="1" opacity=".7" />
              </g>
            </g>
          </svg>
        </figure>
        <div className="sp-swab-clean-room" aria-hidden="true" />
      </div>
    </>
  );
}
