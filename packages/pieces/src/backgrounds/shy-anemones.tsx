import type { ComponentProps } from 'react';
import { createRandom } from '../kit/random.ts';
import { vars } from '../kit/split.tsx';
import { Style, classes } from '../kit/style.tsx';

const css = `
.sp-shy-anemones{position:relative;width:100%;height:100%;overflow:clip;background:light-dark(#2f7f86,#0b2a33);touch-action:pan-y}
.sp-shy-anemones-floor{position:absolute;inset:0;width:100%;height:100%}
.sp-shy-anemones-one{position:absolute;width:var(--size);aspect-ratio:1;translate:-50% -50%;left:var(--x);top:var(--y)}
.sp-shy-anemones-one svg{width:100%;height:100%;overflow:visible;pointer-events:none}
.sp-shy-anemones-hit{position:absolute;inset:14%;border-radius:50%}
.sp-shy-anemones-arm{transition:scale 1100ms cubic-bezier(.4,0,.3,1.25) calc(700ms + var(--late)*190ms),rotate 1400ms ease-out calc(700ms + var(--late)*190ms)}
.sp-shy-anemones-sway{animation:sp-shy-anemones-sway var(--t) ease-in-out var(--d) infinite alternate}
.sp-shy-anemones-mouth{transition:scale 600ms ease-out 900ms}
.sp-shy-anemones-bud{opacity:0;scale:.55;transition:opacity 500ms ease 900ms,scale 900ms cubic-bezier(.4,0,.3,1) 900ms}
.sp-shy-anemones-hit:hover~svg .sp-shy-anemones-bud{opacity:1;scale:1;transition:opacity 90ms ease 90ms,scale var(--sp-pop) 90ms}
.sp-shy-anemones-hit:hover~svg .sp-shy-anemones-arm{scale:.34;rotate:75deg;transition:scale 150ms cubic-bezier(.3,0,.2,1) calc(var(--late)*6ms),rotate 180ms ease-in}
.sp-shy-anemones-hit:hover~svg .sp-shy-anemones-mouth{scale:1.35;transition:scale 120ms}
@keyframes sp-shy-anemones-sway{from{rotate:-9deg;scale:.94}to{rotate:9deg;scale:1.04}}
@media (prefers-reduced-motion:reduce){.sp-shy-anemones-sway{animation:none}.sp-shy-anemones .sp-shy-anemones-arm,.sp-shy-anemones .sp-shy-anemones-mouth,.sp-shy-anemones .sp-shy-anemones-bud{transition:none}}
@media (forced-colors:active){.sp-shy-anemones-arm path{stroke:CanvasText}}
`;

// lint-ok: physical - anemones sit where they sit in a pool, in any reading direction.
/** Across and down in percent, size in pixels, colour. */
const PLACES: readonly (readonly [number, number, number, number])[] = [
  [25, 33, 150, 0],
  [50, 62, 176, 1],
  [77, 37, 132, 2],
  [61, 79, 104, 3],
  [12, 77, 112, 2],
  [57, 15, 96, 3],
  [90, 76, 120, 0],
  [96, 11, 108, 1],
  [3, 7, 100, 3],
];

/** Body, arm, tip. */
const COATS = [
  ['#8f2f4d', '#f0668a', '#ffd3df'],
  ['#2f6b3f', '#8fd46a', '#f2ffc9'],
  ['#a4501f', '#ff9d42', '#ffe6bd'],
  ['#54348a', '#b18cf2', '#eadfff'],
] as const;

export interface ShyAnemonesProps extends ComponentProps<'div'> {
  /** How many arms each anemone has. */
  arms?: number;
}

/** A rock pool of waving anemones. Brush one and it snaps its arms inside, then opens again, one arm at a time. */
export function ShyAnemones({ arms = 22, className, children, ...props }: ShyAnemonesProps) {
  const chance = createRandom(17);
  return (
    <>
      <Style name="shy-anemones">{css}</Style>
      <div {...props} className={classes('sp sp-shy-anemones', className)}>
        <svg className="sp-shy-anemones-floor" viewBox="0 0 400 360" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
          {Array.from({ length: 34 }, (_, index) => {
            const x = chance() * 420 - 10;
            const y = chance() * 380 - 10;
            const r = 10 + chance() ** 2 * 42;
            return (
              <g key={index} transform={`translate(${x.toFixed(0)} ${y.toFixed(0)}) rotate(${Math.round(chance() * 180)})`}>
                <ellipse cx="3" cy="6" rx={r} ry={r * 0.7} fill="#001014" opacity=".22" />
                <ellipse rx={r} ry={r * 0.7} fill={index % 3 ? 'light-dark(#547b76,#193a3e)' : 'light-dark(#9a8b70,#3b362c)'} />
                <ellipse cx={-r * 0.2} cy={-r * 0.22} rx={r * 0.55} ry={r * 0.3} fill="#fff" opacity=".09" />
              </g>
            );
          })}
          {Array.from({ length: 90 }, (_, index) => (
            <circle key={index} cx={(chance() * 400).toFixed(0)} cy={(chance() * 360).toFixed(0)} r={(0.6 + chance() * 1.8).toFixed(1)} fill="light-dark(#e9dfc4,#8d9c92)" opacity=".55" />
          ))}
        </svg>
        {PLACES.map(([x, y, size, coat], place) => {
          const [body, arm, tip] = COATS[coat]!;
          return (
            <div key={place} className="sp-shy-anemones-one" style={vars({ '--x': `${x}%`, '--y': `${y}%`, '--size': `${size}px` })}>
              <span className="sp-shy-anemones-hit" />
              <svg viewBox="-60 -60 120 120" aria-hidden="true">
                <circle cx="3" cy="6" r="25" fill="#001014" opacity=".3" />
                <circle r="24" fill={body} />
                {[0, 1].map((ring) =>
                  Array.from({ length: arms - ring * 8 }, (_, index) => {
                    const turn = (index / (arms - ring * 8)) * 360 + ring * 13 + place * 31;
                    const reach = (ring ? 31 : 48) + chance() * 10;
                    const curl = 6 + chance() * 8;
                    return (
                      <g key={`${ring}${index}`} transform={`rotate(${turn.toFixed(0)})`}>
                        <g className="sp-shy-anemones-sway" style={vars({ '--t': `${(1.7 + chance() * 1.6).toFixed(2)}s`, '--d': `${(-chance() * 4).toFixed(2)}s` })}>
                          {/* Arms come out again in a scattered order, not round like a clock. */}
                          <g className="sp-shy-anemones-arm" style={vars({ '--late': (index * 7 + ring * 3) % (arms - ring * 8) })}>
                            <path d={`M8 0Q${reach * 0.6} ${-curl} ${reach} ${curl * 0.4}`} fill="none" stroke={arm} strokeWidth={ring ? 5.5 : 6.5} strokeLinecap="round" />
                            <circle cx={reach} cy={curl * 0.4} r={ring ? 2.6 : 3} fill={tip} />
                          </g>
                        </g>
                      </g>
                    );
                  }),
                )}
                <g className="sp-shy-anemones-mouth">
                  {/* The mouth: a puckered slit in a fat lip. */}
                  <circle r="11" fill={body} />
                  <ellipse rx="6.5" ry="3.5" fill="#1b0d14" opacity=".6" stroke={tip} strokeWidth="1.5" />
                </g>
                {/* Shut, it is a wet dome drawn tight like a bag, with the last tips caught round its hem. */}
                <g className="sp-shy-anemones-bud">
                  <circle r="18" fill={body} stroke={arm} strokeWidth="2" />
                  <ellipse cx="-5" cy="-7" rx="8" ry="5" transform="rotate(-35 -5 -7)" fill="#fff" opacity=".2" />
                  <path d={[0, 45, 90, 135, 180, 225, 270, 315].map((turn) => { const a = (turn * Math.PI) / 180; const at = (r: number, lean: number) => `${(Math.cos(a + lean) * r).toFixed(1)} ${(Math.sin(a + lean) * r).toFixed(1)}`; return `M${at(4, 0)}Q${at(10, 0.45)} ${at(15, 0.2)}`; }).join('')} fill="none" stroke="#1b0d14" strokeOpacity=".35" strokeWidth="1.6" strokeLinecap="round" />
                  <circle r="3" fill="#1b0d14" opacity=".55" />
                </g>
              </svg>
            </div>
          );
        })}
        {children}
      </div>
    </>
  );
}
