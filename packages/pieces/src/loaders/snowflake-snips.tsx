import { useId, type ComponentProps } from 'react';
import { vars } from '../kit/split.tsx';
import { Style, classes } from '../kit/style.tsx';

/** What the scissors take out of the folded wedge, one for each step. The axis is at x 0, the far fold at 30 degrees. */
const NOTCHES = [
  { points: '-2,-112 9,-112 -2,-86', side: -1, at: [2, -98] },
  { points: '70,-94 8,-68 62,-60', side: 1, at: [34, -70] },
  { points: '-2,-62 7,-52 -2,-40', side: -1, at: [2, -52] },
  { points: '52,-52 7,-38 42,-34', side: 1, at: [24, -40] },
  { points: '-2,-28 8,-19 -2,-11', side: -1, at: [2, -20] },
  { points: '34,-28 6,-23 24,-14', side: 1, at: [15, -22] },
] as const;
/** The wedge: centre, the tip of an arm, and the far fold. */
const WEDGE = 'M0 0V-104L20 -98L34 -92L54 -93.500Z';

const css = `
.sp-snowflake-snips{display:grid;justify-items:center;gap:10px;font-weight:600}
.sp-snowflake-snips svg{width:220px;height:220px;border-radius:18px;background:light-dark(#2b50a8,#182a55);border:1px solid transparent}
.sp-snowflake-snips-sheet{translate:-33px 92px;scale:1.75;transition:translate var(--sp-settle),scale var(--sp-settle)}
.sp-snowflake-snips-turn{rotate:0deg;transition:rotate 620ms var(--sp-both) calc(var(--i)*45ms + 160ms)}
.sp-snowflake-snips-flip{transition:scale 280ms var(--sp-both)}
.sp-snowflake-snips-notch{opacity:0;transition:opacity 1ms 190ms}
.sp-snowflake-snips-notch[data-cut]{opacity:1}
.sp-snowflake-snips-off{opacity:0;animation:sp-snowflake-snips-off 640ms cubic-bezier(.5,0,.9,.6) 190ms both}
.sp-snowflake-snips-scissors{animation:sp-snowflake-snips-come 460ms var(--sp-out) both}
.sp-snowflake-snips-blade{animation:sp-snowflake-snips-snip 460ms ease-in both}
[data-done] .sp-snowflake-snips-sheet{translate:0 0;scale:.93}
[data-done] .sp-snowflake-snips-turn{rotate:var(--a)}
[data-done] .sp-snowflake-snips-flip[data-odd]{scale:-1 1}
@keyframes sp-snowflake-snips-off{0%{opacity:1}100%{opacity:0;translate:var(--x) 46px;rotate:var(--r)}}
@keyframes sp-snowflake-snips-come{0%{opacity:0;translate:var(--x) 0}35%{opacity:1;translate:0 0}75%{opacity:1;translate:0 0}100%{opacity:0;translate:var(--x) 0}}
@keyframes sp-snowflake-snips-snip{0%,30%{rotate:var(--open)}45%,70%{rotate:0deg}100%{rotate:var(--open)}}
@media (prefers-reduced-motion:reduce){.sp-snowflake-snips :is(.sp-snowflake-snips-sheet,.sp-snowflake-snips-turn,.sp-snowflake-snips-flip){transition:none}.sp-snowflake-snips :is(.sp-snowflake-snips-scissors,.sp-snowflake-snips-off){display:none}.sp-snowflake-snips .sp-snowflake-snips-blade{animation:none}}
`;

export interface SnowflakeSnipsProps extends ComponentProps<'div'> {
  /** How many of the six cuts are made. At six the paper unfolds. */
  step: number;
  /** What is being waited for. */
  label?: string;
  /** Said when the flake is open. */
  doneLabel?: string;
}

/** Scissors cut one notch per step from a folded wedge of paper. At the last step it unfolds into a snowflake. */
export function SnowflakeSnips({ step, label = 'Loading', doneLabel = 'Done', className, ...props }: SnowflakeSnipsProps) {
  const id = useId();
  const cut = Math.min(NOTCHES.length, Math.max(0, Math.floor(step)));
  const done = cut === NOTCHES.length;
  const last = done ? undefined : NOTCHES[cut - 1];
  return (
    <>
      <Style name="snowflake-snips">{css}</Style>
      <div {...props} className={classes('sp sp-snowflake-snips', className)} data-done={done || undefined}>
        <svg viewBox="-110 -110 220 220" role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={NOTCHES.length} aria-valuenow={cut}>
          <defs>
            <mask id={id} maskUnits="userSpaceOnUse" x="-20" y="-130" width="110" height="150">
              <rect x="-20" y="-130" width="110" height="150" fill="#fff" />
              {NOTCHES.map((notch, index) => (
                <polygon key={index} className="sp-snowflake-snips-notch" data-cut={index < cut || undefined} points={notch.points} fill="#000" />
              ))}
            </mask>
          </defs>
          <g className="sp-snowflake-snips-sheet">
            {Array.from({ length: 12 }, (_, index) => (
              <g key={index} className="sp-snowflake-snips-turn" style={vars({ '--i': Math.floor(index / 2), '--a': `${Math.floor(index / 2) * 60}deg` })}>
                <g className="sp-snowflake-snips-flip" data-odd={index % 2 === 1 || undefined}>
                  <g mask={`url(#${id})`}>
                    <path d={WEDGE} fill={index % 2 ? '#eef3ff' : '#fff'} stroke="#fff" strokeWidth=".6" />
                  </g>
                </g>
              </g>
            ))}
            {/* The folds, while it is still a wedge: the layers underneath show along the edge. */}
            {!done && <path d="M0 2L57 -92M1 4L60 -90.500" fill="none" stroke="#c3d2fb" strokeWidth="1" />}
            {last && (
              <g key={cut} style={vars({ '--x': `${last.side * 26}px`, '--r': `${last.side * 70}deg` })}>
                <polygon className="sp-snowflake-snips-off" points={last.points} fill="#fff" style={{ transformBox: 'fill-box', transformOrigin: 'center' }} />
                <g transform={`translate(${last.at[0]} ${last.at[1]}) scale(${last.side * 0.62} 0.62)`}>
                  <g className="sp-snowflake-snips-scissors" style={vars({ '--x': '30px' })}>
                    {[1, -1].map((half) => (
                      <g key={half} className="sp-snowflake-snips-blade" style={vars({ '--open': `${half * 24}deg` })}>
                        <path d={`M-8 0L30 ${-half * 5}L30 ${half}Z`} fill="#c9d1dc" stroke="#555f6e" strokeWidth="1" />
                        <path d={`M28 0L44 ${half * 10}`} stroke="#ff7a3d" strokeWidth="5" />
                        <circle cx="50" cy={half * 14} r="8" fill="none" stroke="#ff7a3d" strokeWidth="5" />
                      </g>
                    ))}
                    <circle cx="28" r="2.500" fill="#555f6e" />
                  </g>
                </g>
              </g>
            )}
          </g>
        </svg>
        <span role="status">{done ? doneLabel : label}</span>
      </div>
    </>
  );
}
