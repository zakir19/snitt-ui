import type { ComponentProps } from 'react';
import { vars } from '../kit/split.tsx';
import { Style, classes } from '../kit/style.tsx';

const css = `
.sp-moored-boats{position:relative;width:100%;height:100%;overflow:clip;background:light-dark(#a9d2d0,#10303a)}
.sp-moored-boats-sea{position:absolute;inset:0;width:100%;height:100%}
.sp-moored-boats-buoy{position:absolute;overflow:visible}
.sp-moored-boats-swing{animation:sp-moored-boats-swing var(--sp-moored-boats-t) var(--d) infinite both}
.sp-moored-boats-yaw{animation:sp-moored-boats-yaw var(--y) ease-in-out var(--d) infinite alternate}
.sp-moored-boats-water{animation:sp-moored-boats-water var(--sp-moored-boats-t) cubic-bezier(.45,0,.55,1) -1.2s infinite}
@keyframes sp-moored-boats-swing{
0%,34%{rotate:0deg;animation-timing-function:cubic-bezier(.55,0,.3,1)}
46%{rotate:193deg;animation-timing-function:ease-in-out}51%{rotate:173deg;animation-timing-function:ease-in-out}56%{rotate:184deg;animation-timing-function:ease-in-out}
60%,84%{rotate:180deg;animation-timing-function:cubic-bezier(.55,0,.3,1)}
96%{rotate:371deg;animation-timing-function:ease-in-out}100%{rotate:360deg}}
@keyframes sp-moored-boats-yaw{from{rotate:-5deg}to{rotate:5deg}}
@keyframes sp-moored-boats-water{0%,100%{translate:-40px 0}50%{translate:40px 0}}
@media (prefers-reduced-motion:reduce){.sp-moored-boats :is(.sp-moored-boats-swing,.sp-moored-boats-yaw,.sp-moored-boats-water){animation:none;rotate:14deg}.sp-moored-boats .sp-moored-boats-water{rotate:none}}
`;

/**
 * Where each buoy lies, across and down as parts of the room left once a boat
 * can swing all the way round without leaving the water, and its paint.
 */
const BOATS: readonly (readonly [number, number, number])[] = [
  [0.08, 0.04, 0],
  [0.86, 0, 1],
  [0.56, 0.3, 2],
  [0, 0.48, 1],
  [1, 0.52, 3],
  [0.38, 0.72, 0],
  [0.92, 1, 2],
  [0.04, 1, 3],
];
/** How far a boat reaches from its buoy. */
const REACH = 84;
const PAINT = ['#f7f1e3', '#c8452f', '#24456b', '#e8a93a'];

export interface MooredBoatsProps extends ComponentProps<'div'> {
  /** Seconds for the tide to come in and go out again. */
  tide?: number;
}

/** Small boats on their moorings. When the tide turns, each comes round to face the new current, nearest first. */
export function MooredBoats({ tide = 12, className, children, style, ...props }: MooredBoatsProps) {
  return (
    <>
      <Style name="moored-boats">{css}</Style>
      <div {...props} className={classes('sp sp-moored-boats', className)} style={{ ...vars({ '--sp-moored-boats-t': `${tide}s` }), ...style }}>
        <svg className="sp-moored-boats-sea" viewBox="0 0 480 360" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
          {/* The current itself: short streaks that slow, stop and run back. */}
          <g className="sp-moored-boats-water" stroke="light-dark(#fff,#7fb7bd)" strokeWidth="2" strokeLinecap="round" opacity=".45">
            {Array.from({ length: 46 }, (_, index) => {
              const x = ((index * 137) % 560) - 40;
              const y = ((index * 89) % 348) + 8;
              return <path key={index} d={`M${x} ${y}h${10 + ((index * 7) % 26)}`} />;
            })}
          </g>
        </svg>
        {BOATS.map(([across, down, paint], index) => {
          // The turn starts where the new water arrives: at the left, then across.
          const delay = across * 1900 + ((index * 53) % 7) * 60 - 2600;
          return (
            <svg
              key={index}
              className="sp-moored-boats-buoy"
              width="1"
              height="1"
              aria-hidden="true"
              style={{ left: `calc(${REACH}px + (100% - ${REACH * 2}px) * ${across})`, top: `calc(${REACH}px + (100% - ${REACH * 2}px) * ${down})` }}
            >
              <g className="sp-moored-boats-swing" style={vars({ '--d': `${delay}ms` })}>
                <g className="sp-moored-boats-yaw" style={vars({ '--y': `${2.6 + (index % 4) * 0.45}s` })}>
                  <path d="M0 0Q12 3 22 0" fill="none" stroke="light-dark(#3d4a4c,#c9dcdc)" strokeWidth="1.4" />
                  <path d="M80 -9q20 3 34 -4M80 9q20 -3 34 4" fill="none" stroke="light-dark(#fff,#8cc0c6)" strokeWidth="1.6" strokeLinecap="round" opacity=".7" />
                  <g transform="translate(22 0)">
                    <path d="M0 0C12 -13 36 -16 58 -11V11C36 16 12 13 0 0Z" transform="translate(5 7)" fill="#04181d" opacity=".22" />
                    <path d="M0 0C12 -13 36 -16 58 -11V11C36 16 12 13 0 0Z" fill={PAINT[paint]} stroke="#1a2528" strokeWidth="1.5" />
                    <path d="M8 0C17 -8 34 -11 52 -7.5V7.500C34 11 17 8 8 0Z" fill="#b98a55" />
                    <path d="M24 -9V9M40 -9V9" stroke="#f0d9b0" strokeWidth="4" />
                    <path d="M58 -5h6v10h-6z" fill="#1a2528" />
                  </g>
                </g>
              </g>
              <circle r="7" fill="#e4572e" stroke="#fff7e6" strokeWidth="2.5" />
            </svg>
          );
        })}
        {children}
      </div>
    </>
  );
}
